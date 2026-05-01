"""
backend/api/routes/backtest.py
Backtesting REST endpoints.
"""
from fastapi import APIRouter, BackgroundTasks, Query
from backtesting.walk_forward import run_walk_forward
from data.ingestion.market_data import fetch_ohlcv

router = APIRouter(prefix="/api/backtest", tags=["backtest"])
_results_cache: dict = {}


@router.get("/run")
async def run_backtest(
    symbol:       str = Query("AAPL"),
    train_months: int = Query(36, ge=6,  le=120),
    test_months:  int = Query(6,  ge=1,  le=24),
):
    """Run walk-forward backtest and return results."""
    bars   = await fetch_ohlcv(symbol, period="5y", interval="1d")
    result = await run_walk_forward(symbol, bars, train_months, test_months)
    _results_cache[symbol] = result
    return {
        "symbol":       result.symbol,
        "windows":      len(result.windows),
        "aggregate":    result.aggregate,
        "equity_curve": result.equity_curve[:90],
    }


@router.get("/results/{symbol}")
async def get_results(symbol: str):
    """Get cached backtest results for a symbol."""
    r = _results_cache.get(symbol)
    if not r:
        return {"error": "No results. Run backtest first."}
    return {
        "symbol":    r.symbol,
        "aggregate": r.aggregate,
        "windows":   [{"id": w.window_id, "metrics": w.metrics} for w in r.windows],
    }
