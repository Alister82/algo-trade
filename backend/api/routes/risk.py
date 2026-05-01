"""
backend/api/routes/risk.py
Risk engine REST endpoints.
"""
from fastapi import APIRouter
from risk.risk_engine import risk_engine
from risk.position_sizing import position_size, atr_stop_levels

router = APIRouter(prefix="/api/risk", tags=["risk"])


@router.get("/status")
async def get_risk_status():
    """Current risk engine status and metrics."""
    return risk_engine.get_status()


@router.post("/kelly")
async def calculate_kelly(
    balance: float = 100000,
    win_rate: float = 0.63,
    rr_ratio: float = 2.0,
    entry_price: float = 186.50,
    stop_loss_price: float = 182.00,
    confidence: float = 0.80,
):
    """Calculate Kelly Criterion position size."""
    return position_size(balance, win_rate, rr_ratio, entry_price, stop_loss_price, confidence)


@router.post("/atr-levels")
async def calculate_atr_levels(
    entry_price: float,
    direction: str = "BUY",
    atr: float = 2.8,
    sl_mult: float = 2.0,
    tp_mult: float = 4.0,
):
    """Calculate ATR-based stop loss and take profit levels."""
    return atr_stop_levels(entry_price, direction, atr, sl_mult, tp_mult)
