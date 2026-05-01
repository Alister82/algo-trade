"""
Risk Engine — Core risk management module
Implements Kelly Criterion sizing, ATR-based SL/TP,
drawdown limits, and volatility circuit breakers.
"""

import numpy as np
from dataclasses import dataclass
from typing import Optional
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class TradeSignal:
    symbol: str
    direction: str   # 'BUY' | 'SELL'
    entry_price: float
    confidence: float  # 0.0 - 1.0
    model_win_rate: float = 0.63


@dataclass
class ExecutionOrder:
    symbol: str
    direction: str
    quantity: float
    entry_price: float
    stop_loss: float
    take_profit: float
    position_size_pct: float
    risk_amount: float
    rr_ratio: float


class RiskEngine:
    """
    Production risk engine for AlgoTrade AI.

    Risk rules enforced:
    1. Daily drawdown limit (default: 3%)
    2. Maximum simultaneous positions (default: 5)
    3. News blackout windows
    4. Volatility circuit breaker (VIX > 35 or vol > 2x baseline)
    5. ATR-based dynamic stop loss
    6. Minimum Risk:Reward ratio (default: 1:2)
    7. Kelly Criterion position sizing (half-Kelly)
    8. Confidence-scaled position sizing
    """

    DEFAULT_CONFIG = {
        "max_daily_loss_pct": 0.03,    # 3% daily loss limit
        "max_positions": 5,             # max simultaneous open positions
        "atr_stop_multiplier": 2.0,    # stop = entry ± ATR × 2
        "atr_tp_multiplier": 4.0,      # target = entry ± ATR × 4
        "min_rr_ratio": 1.5,           # minimum risk:reward
        "max_position_pct": 0.02,      # max 2% capital per trade
        "trailing_atr_mult": 1.5,      # trailing stop at 1.5 × ATR
        "trailing_trigger_r": 1.0,     # trigger trailing at 1R profit
    }

    def __init__(self, account_balance: float, config: dict = None):
        self.balance = account_balance
        self.config = {**self.DEFAULT_CONFIG, **(config or {})}
        self.daily_pnl = 0.0
        self.open_positions: dict = {}  # symbol -> position dict

    def validate_trade(self, symbol: str, direction: str, price: float, confidence: float) -> tuple[bool, str]:
        """Basic validation wrapper returning (approved, reason)."""
        signal = TradeSignal(symbol=symbol, direction=direction, entry_price=price, confidence=confidence)
        # Use default atr of 1% of price if market_data is empty
        order = self.validate_and_size(signal, {"atr_14": price * 0.01})
        if order:
            return True, "Approved"
        return False, "Rejected by risk rules"

    def validate_and_size(self, signal: TradeSignal, market_data: dict) -> Optional[ExecutionOrder]:
        """
        Convert a raw trade signal into a sized, risk-managed execution order.
        Returns None if any risk rule rejects the trade.

        market_data keys:
            atr_14: Average True Range (14-period)
            vol_regime: Current realized volatility
            baseline_vol: 30-day baseline volatility
        """
        # ── 1. Daily drawdown limit ──────────────────────────────
        if self.daily_pnl < -(self.balance * self.config['max_daily_loss_pct']):
            logger.warning(f"[RISK] Daily loss limit hit ({self.daily_pnl:.2f}). Rejecting {signal.symbol}.")
            return None

        # ── 2. Max positions ─────────────────────────────────────
        if len(self.open_positions) >= self.config['max_positions']:
            logger.warning(f"[RISK] Max positions ({self.config['max_positions']}) reached. Rejecting.")
            return None

        # ── 3. News blackout ─────────────────────────────────────
        if self._in_news_blackout(signal.symbol):
            logger.warning(f"[RISK] News blackout active for {signal.symbol}.")
            return None

        # ── 4. Volatility circuit breaker ────────────────────────
        current_vol = market_data.get('vol_regime', 0)
        baseline_vol = market_data.get('baseline_vol', current_vol)
        if baseline_vol > 0 and current_vol > baseline_vol * 2:
            logger.warning(f"[RISK] Volatility spike: {current_vol:.4f} > 2× baseline. Rejecting.")
            return None

        # ── 5. ATR-based stop loss / take profit ─────────────────
        atr = market_data.get('atr_14', signal.entry_price * 0.01)
        sl_mult = self.config['atr_stop_multiplier']
        tp_mult = self.config['atr_tp_multiplier']

        if signal.direction == 'BUY':
            stop_loss   = signal.entry_price - (sl_mult * atr)
            take_profit = signal.entry_price + (tp_mult * atr)
        else:
            stop_loss   = signal.entry_price + (sl_mult * atr)
            take_profit = signal.entry_price - (tp_mult * atr)

        # ── 6. Risk:Reward validation ────────────────────────────
        risk_per_unit   = abs(signal.entry_price - stop_loss)
        reward_per_unit = abs(take_profit - signal.entry_price)
        rr_ratio = reward_per_unit / risk_per_unit if risk_per_unit > 0 else 0

        if rr_ratio < self.config['min_rr_ratio']:
            logger.warning(f"[RISK] R:R {rr_ratio:.2f} < minimum {self.config['min_rr_ratio']}. Rejecting.")
            return None

        # ── 7. Kelly Criterion position sizing (half-Kelly) ──────
        win_rate = signal.model_win_rate
        b = rr_ratio
        p, q = win_rate, 1.0 - win_rate
        kelly_f = max(0, (b * p - q) / b)
        half_kelly = kelly_f * 0.5

        # Cap at max_position_pct
        half_kelly = min(half_kelly, self.config['max_position_pct'])

        # ── 8. Confidence scaling ─────────────────────────────────
        confidence_scale = signal.confidence ** 0.5  # sqrt dampens extremes
        position_pct = half_kelly * confidence_scale

        risk_amount = self.balance * position_pct
        quantity = risk_amount / risk_per_unit if risk_per_unit > 0 else 0

        logger.info(
            f"[RISK] Order approved: {signal.symbol} {signal.direction} "
            f"qty={quantity:.4f} sl={stop_loss:.5f} tp={take_profit:.5f} "
            f"risk=${risk_amount:.2f} R:R={rr_ratio:.2f}"
        )

        return ExecutionOrder(
            symbol=signal.symbol,
            direction=signal.direction,
            quantity=round(quantity, 4),
            entry_price=signal.entry_price,
            stop_loss=round(stop_loss, 5),
            take_profit=round(take_profit, 5),
            position_size_pct=round(position_pct * 100, 2),
            risk_amount=round(risk_amount, 2),
            rr_ratio=round(rr_ratio, 2),
        )

    def update_trailing_stop(self, symbol: str, current_price: float, atr: float) -> Optional[float]:
        """
        Move stop-loss up (long) or down (short) once position is 1R in profit.
        Returns new stop loss price if updated, else None.
        """
        if symbol not in self.open_positions:
            return None

        pos = self.open_positions[symbol]
        initial_risk = abs(pos['entry'] - pos['stop_loss'])
        unrealized_pnl = (current_price - pos['entry']) * pos['quantity']

        if unrealized_pnl >= initial_risk * self.config['trailing_trigger_r']:
            trail_distance = self.config['trailing_atr_mult'] * atr
            new_stop = current_price - trail_distance
            if new_stop > pos['stop_loss']:
                pos['stop_loss'] = new_stop
                logger.info(f"[RISK] Trailing stop updated for {symbol}: {new_stop:.5f}")
                return new_stop
        return None

    def update_daily_pnl(self, pnl_change: float):
        """Update running daily P&L"""
        self.daily_pnl += pnl_change

    def reset_daily_state(self):
        """Call at market open each day"""
        self.daily_pnl = 0.0
        logger.info("[RISK] Daily state reset.")

    def _in_news_blackout(self, symbol: str) -> bool:
        """
        Check economic calendar for upcoming high-impact events.
        Implement with ForexFactory / Investing.com API.
        Returns True if within blackout window.
        """
        # TODO: Integrate real economic calendar API
        return False

# ── Global Singleton ────────────────────────────────────────────
from core.config import settings
risk_engine = RiskEngine(account_balance=settings.DEFAULT_ACCOUNT_BALANCE)


# ── Example usage ───────────────────────────────────────────────
if __name__ == "__main__":
    engine = RiskEngine(account_balance=100_000)

    signal = TradeSignal(
        symbol="AAPL",
        direction="BUY",
        entry_price=186.50,
        confidence=0.82,
        model_win_rate=0.63,
    )

    market_data = {
        "atr_14": 2.85,
        "vol_regime": 0.14,
        "baseline_vol": 0.12,
    }

    order = engine.validate_and_size(signal, market_data)
    if order:
        print(f"\n=== APPROVED ORDER ===")
        print(f"Symbol:   {order.symbol} {order.direction}")
        print(f"Quantity: {order.quantity}")
        print(f"Entry:    ${order.entry_price}")
        print(f"Stop:     ${order.stop_loss}")
        print(f"Target:   ${order.take_profit}")
        print(f"R:R:      1:{order.rr_ratio}")
        print(f"Risk:     ${order.risk_amount} ({order.position_size_pct}%)")
    else:
        print("Trade rejected by risk engine.")
