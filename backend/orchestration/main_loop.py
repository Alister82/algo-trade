"""
backend/orchestration/main_loop.py
Real autonomous trading loop.

Pipeline every cycle (default: 5 minutes):
  1. Fetch live OHLCV bars  (yfinance)
  2. Compute 80+ technical features  (pandas-ta)
  3. Run LSTM + PPO ensemble prediction
  4. Validate through Risk Engine  (Kelly sizing, drawdown limits)
  5. Execute via BrokerRouter  (PaperBroker by default)
  6. Broadcast prices + signal + portfolio to WebSocket clients

To enable: settings.TRADING_LOOP_ENABLED = True in .env
"""
import asyncio
import logging
import numpy as np
import pandas as pd
from datetime import datetime
from typing import Optional

logger = logging.getLogger(__name__)

# Sequence length the LSTM expects
SEQ_LEN = 60


class TradingLoop:
    """
    Autonomous trading orchestrator.
    Call `start()` as an asyncio background task on server startup.
    """

    def __init__(self, symbols: list[str], interval_seconds: int = 300):
        self.symbols  = set(symbols)
        self.interval = interval_seconds
        self.running  = False
        self.cycle    = 0
        self.last_cycle: Optional[datetime] = None

        # Per-symbol price cache for WebSocket broadcasting
        self._prices: dict[str, float] = {}

    def add_symbol(self, symbol: str) -> bool:
        """Add a symbol to the trading loop. Returns True if added."""
        sym = symbol.upper()
        if sym not in self.symbols:
            self.symbols.add(sym)
            logger.info(f"Added {sym} to TradingLoop")
            return True
        return False

    def remove_symbol(self, symbol: str) -> bool:
        """Remove a symbol from the trading loop. Returns True if removed."""
        sym = symbol.upper()
        if sym in self.symbols:
            self.symbols.remove(sym)
            logger.info(f"Removed {sym} from TradingLoop")
            return True
        return False

    # ── Public control ──────────────────────────────────────────
    async def start(self):
        self.running = True
        logger.info(
            f"🤖 TradingLoop STARTED — {len(self.symbols)} symbols, "
            f"interval={self.interval}s, paper={True}"
        )
        # Kick off a fast price-feed loop (every 3 s) alongside the strategy loop
        asyncio.create_task(self._price_feed_loop())

        while self.running:
            try:
                signals = await self.run_cycle()
                logger.info(
                    f"[Cycle {self.cycle}] {len(signals)} actionable signal(s) generated"
                )
            except Exception as e:
                logger.error(f"TradingLoop cycle error: {e}", exc_info=True)

            await asyncio.sleep(self.interval)

    def stop(self):
        self.running = False
        logger.info("TradingLoop STOPPED")

    @property
    def status(self) -> dict:
        return {
            "running":    self.running,
            "cycle":      self.cycle,
            "interval":   self.interval,
            "symbols":    list(self.symbols),
            "last_cycle": self.last_cycle.isoformat() if self.last_cycle else None,
        }

    # ── Strategy cycle ──────────────────────────────────────────
    async def run_cycle(self) -> list[dict]:
        self.cycle += 1
        self.last_cycle = datetime.utcnow()
        signals = []

        tasks = [self._process_symbol(sym) for sym in self.symbols]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        for sym, result in zip(self.symbols, results):
            if isinstance(result, Exception):
                logger.error(f"Error processing {sym}: {result}")
            elif result:
                signals.append(result)

        return signals

    async def _process_symbol(self, symbol: str) -> Optional[dict]:
        """Full pipeline for a single symbol."""
        from data.ingestion.market_data import fetch_ohlcv
        from features.technical_indicators import compute_features, get_feature_names
        from models.lstm_predictor import lstm_predictor
        from models.rl_agent import ppo_agent
        from models.ensemble import ensemble, ModelPrediction
        from risk.risk_engine import risk_engine
        from risk.position_sizing import atr_stop_levels, position_size
        from execution.broker_interface import broker_router, OrderRequest
        from api.websocket import broadcast

        # ── 1. Fetch data ───────────────────────────────────────
        # Need enough bars for SEQ_LEN + indicator warmup
        bars = await fetch_ohlcv(symbol, period="5d", interval="5m")
        if not bars or len(bars) < SEQ_LEN + 50:
            logger.warning(f"Not enough bars for {symbol} ({len(bars) if bars else 0})")
            return None

        # ── 2. Feature engineering ──────────────────────────────
        df = pd.DataFrame(bars)
        df = df.rename(columns={"open": "Open", "high": "High",
                                 "low": "Low", "close": "Close", "volume": "Volume"})
        df = df.dropna()
        try:
            df_feat = compute_features(df)
        except Exception as e:
            logger.warning(f"Feature computation failed for {symbol}: {e}")
            return None

        feature_cols = get_feature_names(df_feat)
        if not feature_cols:
            return None

        # Build sliding window for LSTM input: (SEQ_LEN, n_features)
        feat_array = df_feat[feature_cols].values.astype(np.float32)
        # Normalise each feature (zero-mean, unit-std) to stabilise LSTM
        mu  = feat_array.mean(axis=0)
        std = feat_array.std(axis=0) + 1e-8
        feat_norm = (feat_array - mu) / std

        if len(feat_norm) < SEQ_LEN:
            return None

        window = feat_norm[-SEQ_LEN:]   # shape: (60, n_features)
        current_price = float(df["Close"].iloc[-1])

        # ATR for stop-level calculation
        atr_col = next((c for c in df_feat.columns if "ATR_14" in c or "atr_14" in c), None)
        atr = float(df_feat[atr_col].iloc[-1]) if atr_col else current_price * 0.005

        # Update price cache for broadcast
        self._prices[symbol] = current_price

        # ── 3. Model inference ─────────────────────────────────
        lstm_pred = lstm_predictor.predict(window)
        ppo_pred  = ppo_agent.predict(window.flatten())  # PPO takes flat obs vector

        # ── 4. Ensemble vote ────────────────────────────────────
        predictions = [
            ModelPrediction(
                action=lstm_pred["action"], confidence=lstm_pred["confidence"],
                probs=lstm_pred["probs"], model="lstm"
            ),
            ModelPrediction(
                action=ppo_pred["action"], confidence=ppo_pred["confidence"],
                probs=ppo_pred["probs"], model="ppo"
            ),
        ]
        vote = ensemble.vote(predictions)

        if vote.get("filtered"):
            logger.debug(f"{symbol}: Signal filtered — {vote.get('filter_reason')}")
            return None

        action     = vote["action"]
        confidence = vote["confidence"]

        # ── 5. Risk validation ──────────────────────────────────
        from core.config import settings
        approved, reason = risk_engine.validate_trade(
            symbol=symbol, direction=action,
            price=current_price, confidence=confidence,
        )

        # Compute SL/TP and sizing
        levels = atr_stop_levels(current_price, action, atr,
                                  sl_mult=settings.ATR_STOP_MULT,
                                  tp_mult=settings.ATR_TP_MULT)
        sizing = position_size(
            account_balance  = broker_router.paper.balance,
            win_rate         = 0.55,   # conservative estimate before model history
            rr_ratio         = levels["rr_ratio"],
            entry_price      = current_price,
            stop_loss_price  = levels["stop_loss"],
            confidence       = confidence,
            max_pct          = settings.MAX_POSITION_PCT if hasattr(settings, "MAX_POSITION_PCT") else 0.02,
        )

        signal_payload = {
            "id":         f"SIG-{self.cycle:06d}-{symbol}",
            "symbol":     symbol,
            "action":     action,
            "confidence": confidence,
            "agreement":  vote.get("agreement", 0),
            "price":      round(current_price, 4),
            "stop_loss":  levels["stop_loss"],
            "take_profit":levels["take_profit"],
            "rr_ratio":   levels["rr_ratio"],
            "quantity":   sizing.get("quantity", 0),
            "risk_amount":sizing.get("risk_amount", 0),
            "lstm":       lstm_pred["confidence"],
            "ppo":        ppo_pred["confidence"],
            "approved":   approved,
            "reason":     reason,
            "time":       datetime.utcnow().strftime("%H:%M:%S"),
            "timestamp":  datetime.utcnow().isoformat(),
        }

        # ── 6. Broadcast signal to frontend & record it ─────────
        await broadcast("signal", signal_payload)
        try:
            from api.routes.signals import record_signal
            record_signal(signal_payload)
        except Exception:
            pass

        # ── 7. Execute if approved ──────────────────────────────
        if approved and action in ("BUY", "SELL"):
            order = OrderRequest(
                symbol      = symbol,
                direction   = action,
                quantity    = sizing.get("quantity", 0),
                stop_loss   = levels["stop_loss"],
                take_profit = levels["take_profit"],
            )
            result = await broker_router.place_order(order, current_price)
            if result.success:
                logger.info(
                    f"✅ {action} {sizing.get('quantity', 0):.4f} {symbol} "
                    f"@ {result.fill_price} | SL={levels['stop_loss']} TP={levels['take_profit']}"
                )
                # Broadcast updated portfolio
                equity = broker_router.paper.get_equity({symbol: current_price})
                await broadcast("portfolio", {
                    "balance":       round(broker_router.paper.balance, 2),
                    "equity":        round(equity, 2),
                    "daily_pnl":     round(equity - 100_000, 2),
                    "daily_pnl_pct": round((equity - 100_000) / 100_000 * 100, 2),
                    "mode":          "paper",
                })
            else:
                logger.error(f"Order failed for {symbol}: {result.error}")

        return signal_payload

    # ── Price feed ──────────────────────────────────────────────
    async def _price_feed_loop(self):
        """
        Broadcast latest prices every 3 seconds using cached values
        that are updated each strategy cycle. Fills in the UI
        between the longer 5-minute strategy cycles.
        """
        from data.ingestion.market_data import fetch_live_price
        from api.websocket import broadcast

        while self.running:
            await asyncio.sleep(3)
            if not self._prices:
                continue
            # Fetch latest quote for each symbol concurrently
            tasks = [fetch_live_price(sym) for sym in self.symbols]
            quotes = await asyncio.gather(*tasks, return_exceptions=True)
            price_map = {}
            for q in quotes:
                if isinstance(q, dict) and "symbol" in q:
                    price_map[q["symbol"]] = {"price": q["price"], "symbol": q["symbol"]}
                    self._prices[q["symbol"]] = q["price"]
            if price_map:
                await broadcast("prices", price_map)


# ── Singleton ─────────────────────────────────────────────────
from core.config import settings as _settings

trading_loop = TradingLoop(
    symbols=[
        "AAPL", "TSLA", "NVDA", "SPY", "QQQ",
        "EURUSD=X", "GBPUSD=X",          # yfinance forex tickers
    ],
    interval_seconds=300,
)
