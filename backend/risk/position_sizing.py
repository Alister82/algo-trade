"""
backend/risk/position_sizing.py
Kelly Criterion position sizing with safety constraints.
"""
import numpy as np
import logging

logger = logging.getLogger(__name__)


def kelly_fraction(win_rate: float, avg_win: float, avg_loss: float) -> float:
    """
    Full Kelly Criterion.
    f* = (b × p − q) / b
    where b = avg_win/avg_loss, p = win_rate, q = 1 - p
    """
    if avg_loss <= 0:
        return 0.0
    b = avg_win / avg_loss
    p = win_rate
    q = 1.0 - p
    f = (b * p - q) / b
    return max(0.0, f)


def half_kelly(win_rate: float, avg_win: float, avg_loss: float) -> float:
    """Half-Kelly for safer position sizing (standard in practice)."""
    return kelly_fraction(win_rate, avg_win, avg_loss) * 0.5


def position_size(
    account_balance: float,
    win_rate: float,
    rr_ratio: float,
    entry_price: float,
    stop_loss_price: float,
    confidence: float = 1.0,
    max_pct: float = 0.02,
) -> dict:
    """
    Compute final position size combining Kelly + ATR stop.

    Args:
        account_balance: Total account equity
        win_rate: Historical win rate (0–1)
        rr_ratio: Risk:Reward ratio of the trade
        entry_price: Trade entry price
        stop_loss_price: Stop loss price
        confidence: Model confidence (0–1) — scales down size
        max_pct: Hard cap on position size as % of equity

    Returns:
        dict with quantity, risk_amount, position_pct, etc.
    """
    # Risk per unit
    risk_per_unit = abs(entry_price - stop_loss_price)
    if risk_per_unit <= 0:
        return {"error": "Invalid stop loss"}

    # Kelly sizing
    avg_win  = rr_ratio * risk_per_unit
    avg_loss = risk_per_unit
    f        = half_kelly(win_rate, avg_win, avg_loss)

    # Scale by confidence and cap at max_pct
    f_scaled = f * (confidence ** 0.5)
    f_final  = min(f_scaled, max_pct)

    risk_amount = account_balance * f_final
    quantity    = risk_amount / risk_per_unit

    return {
        "quantity":      round(quantity,    4),
        "risk_amount":   round(risk_amount, 2),
        "position_pct":  round(f_final * 100, 3),
        "full_kelly":    round(kelly_fraction(win_rate, avg_win, avg_loss) * 100, 3),
        "half_kelly":    round(half_kelly(win_rate, avg_win, avg_loss) * 100, 3),
        "scaled_kelly":  round(f_final * 100, 3),
        "risk_per_unit": round(risk_per_unit, 5),
    }


def atr_stop_levels(
    entry_price: float,
    direction: str,      # "BUY" or "SELL"
    atr: float,
    sl_mult: float = 2.0,
    tp_mult: float = 4.0,
) -> dict:
    """Compute ATR-based stop loss and take profit levels."""
    if direction.upper() == "BUY":
        stop_loss   = entry_price - (atr * sl_mult)
        take_profit = entry_price + (atr * tp_mult)
    else:
        stop_loss   = entry_price + (atr * sl_mult)
        take_profit = entry_price - (atr * tp_mult)

    rr = abs(take_profit - entry_price) / abs(entry_price - stop_loss)

    return {
        "entry_price": round(entry_price, 5),
        "stop_loss":   round(stop_loss,   5),
        "take_profit": round(take_profit, 5),
        "rr_ratio":    round(rr,          2),
        "atr":         round(atr,         5),
        "sl_mult":     sl_mult,
        "tp_mult":     tp_mult,
    }
