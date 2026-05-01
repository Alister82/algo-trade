"""
backend/data/ingestion/forex_feed.py
OANDA REST + streaming feed for forex pairs.
Falls back to simulation when API key not configured.
"""
import asyncio
import logging
import random
from datetime import datetime, timedelta
from typing import AsyncGenerator

logger = logging.getLogger(__name__)

FOREX_PAIRS = ["EUR_USD", "GBP_USD", "USD_JPY", "AUD_USD", "USD_CAD"]
BASE_PRICES = {
    "EUR_USD": 1.0842, "GBP_USD": 1.2731,
    "USD_JPY": 154.82, "AUD_USD": 0.6512, "USD_CAD": 1.3645,
}


def oanda_pair(symbol: str) -> str:
    """Convert EUR/USD → EUR_USD for OANDA API."""
    return symbol.replace("/", "_")


async def fetch_forex_candles(pair: str, granularity: str = "M5", count: int = 100) -> list[dict]:
    """
    Fetch OANDA candles. Uses simulation if OANDA key not set.
    granularity: S5, M1, M5, M15, H1, H4, D
    """
    from ..ingestion.market_data import _simulate_ohlcv
    oanda_key = None

    try:
        from ...core.config import settings
        oanda_key = settings.OANDA_API_KEY
    except Exception:
        pass

    if not oanda_key:
        logger.info(f"[MOCK] Simulating {pair} candles")
        return _simulate_ohlcv(pair.replace("_", "/"), count, interval_minutes=5)

    try:
        import oandapyV20
        from oandapyV20.endpoints.instruments import InstrumentsCandles
        from ...core.config import settings

        client  = oandapyV20.API(access_token=oanda_key, environment=settings.OANDA_ENV)
        params  = {"granularity": granularity, "count": count}
        request = InstrumentsCandles(pair, params=params)
        client.request(request)

        bars = []
        for c in request.response["candles"]:
            mid = c["mid"]
            bars.append({
                "symbol":    pair.replace("_", "/"),
                "timestamp": c["time"],
                "open":      float(mid["o"]),
                "high":      float(mid["h"]),
                "low":       float(mid["l"]),
                "close":     float(mid["c"]),
                "volume":    int(c["volume"]),
            })
        return bars
    except Exception as e:
        logger.error(f"OANDA error for {pair}: {e}")
        from ..ingestion.market_data import _simulate_ohlcv
        return _simulate_ohlcv(pair, count)


async def stream_forex_prices(pairs: list[str]) -> AsyncGenerator[dict, None]:
    """
    Async generator yielding simulated live tick prices.
    Replace body with real OANDA streaming when key configured.
    """
    prices = {p: BASE_PRICES.get(p, 1.0) for p in pairs}
    while True:
        for pair in pairs:
            prices[pair] = round(prices[pair] * (1 + random.gauss(0, 0.0005)), 5)
            yield {
                "type":      "price",
                "symbol":    pair.replace("_", "/"),
                "bid":       round(prices[pair] - 0.00015, 5),
                "ask":       round(prices[pair] + 0.00015, 5),
                "mid":       prices[pair],
                "timestamp": datetime.utcnow().isoformat(),
            }
        await asyncio.sleep(0.8)
