"""
backend/api/routes/market.py
Market data REST endpoints.
"""
from fastapi import APIRouter, Query
from data.ingestion.market_data import fetch_ohlcv, fetch_all_prices
from orchestration.main_loop import trading_loop

router = APIRouter(prefix="/api/market", tags=["market"])

SYMBOLS = ["AAPL", "TSLA", "NVDA", "EUR/USD", "GBP/USD", "SPY", "QQQ", "BTC/USD"]


@router.get("/prices")
async def get_prices():
    """Current prices for all tracked symbols."""
    return trading_loop._prices


@router.get("/ohlcv/{symbol}")
async def get_ohlcv(symbol: str, bars: int = Query(100, ge=10, le=500)):
    """OHLCV bars for a symbol."""
    data = await fetch_ohlcv(symbol, period="1mo", interval="5m")
    return {"symbol": symbol, "bars": data[-bars:]}


@router.get("/universe")
async def get_universe():
    """List of all tracked symbols."""
    return {"symbols": list(trading_loop.symbols)}

@router.post("/universe/{symbol}")
async def add_to_universe(symbol: str):
    """Add a symbol to the trading loop."""
    added = trading_loop.add_symbol(symbol)
    return {"success": added, "symbol": symbol}

@router.delete("/universe/{symbol}")
async def remove_from_universe(symbol: str):
    """Remove a symbol from the trading loop."""
    removed = trading_loop.remove_symbol(symbol)
    return {"success": removed, "symbol": symbol}
