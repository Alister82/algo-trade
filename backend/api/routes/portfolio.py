"""
backend/api/routes/portfolio.py
Portfolio state REST endpoints — real PaperBroker data.
"""
from fastapi import APIRouter
from execution.broker_interface import broker_router

router = APIRouter(prefix="/api/portfolio", tags=["portfolio"])


@router.get("")
async def get_portfolio():
    """Current portfolio state from the active broker."""
    paper = broker_router.paper
    # Build a price map from the trading loop's cached prices
    try:
        from orchestration.main_loop import trading_loop
        prices = trading_loop._prices
    except Exception:
        prices = {}

    equity = paper.get_equity(prices)
    pnl    = equity - paper.initial_balance if hasattr(paper, "initial_balance") else 0

    return {
        "balance":       round(paper.balance, 2),
        "equity":        round(equity, 2),
        "daily_pnl":     round(pnl, 2),
        "daily_pnl_pct": round((pnl / (paper.balance + pnl + 1e-8)) * 100, 2),
        "open_positions": len(paper.positions),
        "mode":          "paper",
        "broker":        broker_router.active,
    }


@router.get("/positions")
async def get_positions():
    """All open positions from the active broker."""
    return {"positions": broker_router.get_positions()}


@router.get("/orders")
async def get_orders():
    """Completed order history from the paper broker."""
    orders = broker_router.paper.orders
    return {
        "orders": [
            {
                "order_id":   o.order_id,
                "symbol":     o.symbol,
                "direction":  o.direction,
                "quantity":   o.quantity,
                "fill_price": o.fill_price,
                "timestamp":  o.timestamp,
                "broker":     o.broker,
            }
            for o in reversed(orders[-50:])  # last 50 orders
        ]
    }
