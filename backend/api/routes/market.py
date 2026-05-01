"""
backend/api/routes/market.py
Market data REST endpoints.
"""
from fastapi import APIRouter, Query
from data.ingestion.market_data import fetch_ohlcv, fetch_all_prices
from orchestration.simulator import simulator

router = APIRouter(prefix="/api/market", tags=["market"])

SYMBOLS = ["AAPL", "TSLA", "NVDA", "EUR/USD", "GBP/USD", "SPY", "QQQ", "BTC/USD"]


@router.get("/prices")
async def get_prices():
    """Current prices for all tracked symbols."""
    return simulator.tick_prices()


@router.get("/ohlcv/{symbol}")
async def get_ohlcv(symbol: str, bars: int = Query(100, ge=10, le=500)):
    """OHLCV bars for a symbol."""
    data = await fetch_ohlcv(symbol, period="1mo", interval="5m")
    return {"symbol": symbol, "bars": data[-bars:]}


@router.get("/symbols")
async def get_symbols():
    """List of all tracked symbols."""
    return {"symbols": SYMBOLS}
