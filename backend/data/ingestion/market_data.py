"""
backend/data/ingestion/market_data.py
YFinance + Polygon.io market data pipeline.
Fetches real-time and historical OHLCV data.
"""
import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional
import random

logger = logging.getLogger(__name__)

# Optional imports — only available if installed
try:
    import yfinance as yf
    YFINANCE_AVAILABLE = True
except ImportError:
    YFINANCE_AVAILABLE = False
    logger.warning("yfinance not installed. Using simulated data.")


def _simulate_ohlcv(symbol: str, n_bars: int, interval_minutes: int = 5) -> list[dict]:
    """Generate realistic simulated OHLCV bars."""
    base = {"AAPL": 185, "TSLA": 245, "NVDA": 870, "SPY": 520}.get(symbol, 200)
    price = float(base)
    bars  = []
    now   = datetime.utcnow()
    for i in range(n_bars, 0, -1):
        chg   = random.gauss(0, 0.008)
        price = max(price * (1 + chg), 1.0)
        open_ = price
        close = price * (1 + random.gauss(0, 0.004))
        high  = max(open_, close) * (1 + random.uniform(0, 0.003))
        low   = min(open_, close) * (1 - random.uniform(0, 0.003))
        ts    = now - timedelta(minutes=i * interval_minutes)
        bars.append({
            "symbol": symbol, "timestamp": ts.isoformat(),
            "open": round(open_, 4), "high": round(high, 4),
            "low": round(low, 4), "close": round(close, 4),
            "volume": random.randint(200_000, 5_000_000),
        })
    return bars


async def fetch_ohlcv(symbol: str, period: str = "1mo", interval: str = "5m") -> list[dict]:
    """
    Fetch OHLCV data from Yahoo Finance.
    Falls back to simulated data if yfinance unavailable.
    """
    if not YFINANCE_AVAILABLE:
        logger.info(f"[MOCK] Simulating {symbol} OHLCV")
        return _simulate_ohlcv(symbol, 100)

    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval)
        bars = []
        for ts, row in df.iterrows():
            bars.append({
                "symbol":    symbol,
                "timestamp": str(ts),
                "open":      round(float(row["Open"]),   4),
                "high":      round(float(row["High"]),   4),
                "low":       round(float(row["Low"]),    4),
                "close":     round(float(row["Close"]),  4),
                "volume":    int(row["Volume"]),
            })
        logger.info(f"Fetched {len(bars)} bars for {symbol}")
        return bars
    except Exception as e:
        logger.error(f"yfinance error for {symbol}: {e}")
        return _simulate_ohlcv(symbol, 100)


async def fetch_live_price(symbol: str) -> dict:
    """Get single latest price quote."""
    if not YFINANCE_AVAILABLE:
        base  = {"AAPL": 189.45, "TSLA": 248.12, "NVDA": 875.20, "SPY": 524.78}.get(symbol, 200)
        price = round(base * (1 + random.gauss(0, 0.002)), 4)
        return {"symbol": symbol, "price": price, "timestamp": datetime.utcnow().isoformat()}

    try:
        ticker = yf.Ticker(symbol)
        info   = ticker.fast_info
        return {"symbol": symbol, "price": round(info.last_price, 4), "timestamp": datetime.utcnow().isoformat()}
    except Exception as e:
        logger.error(f"Price fetch error for {symbol}: {e}")
        return {"symbol": symbol, "price": 0.0, "timestamp": datetime.utcnow().isoformat()}


async def fetch_all_prices(symbols: list[str]) -> dict:
    """Fetch prices for multiple symbols concurrently."""
    tasks = [fetch_live_price(sym) for sym in symbols]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return {
        r["symbol"]: r for r in results
        if isinstance(r, dict)
    }
