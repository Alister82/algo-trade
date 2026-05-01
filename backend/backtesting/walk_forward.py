"""
backend/backtesting/walk_forward.py
Walk-Forward Optimization framework to prevent overfitting.
Train on N months, test on M months, roll forward.
"""
import numpy as np
import pandas as pd
import logging
from dataclasses import dataclass, field
from datetime import datetime

logger = logging.getLogger(__name__)


@dataclass
class WFOWindow:
    window_id:   int
    train_start: str
    train_end:   str
    test_start:  str
    test_end:    str
    metrics:     dict = field(default_factory=dict)


@dataclass
class WFOResult:
    symbol:      str
    windows:     list[WFOWindow]
    aggregate:   dict    # average metrics across windows
    equity_curve: list[dict]


def create_wfo_windows(
    df: pd.DataFrame,
    train_months: int = 36,
    test_months:  int = 6,
) -> list[tuple]:
    """
    Split a DataFrame into walk-forward (train, test) window pairs.
    Returns list of (train_df, test_df) tuples.
    """
    df = df.copy()
    df.index = pd.to_datetime(df.index)

    total_months = len(pd.date_range(df.index.min(), df.index.max(), freq="MS"))
    windows      = []
    start_month  = 0

    while start_month + train_months + test_months <= total_months:
        train_start = df.index.min() + pd.DateOffset(months=start_month)
        train_end   = train_start    + pd.DateOffset(months=train_months)
        test_start  = train_end
        test_end    = test_start    + pd.DateOffset(months=test_months)

        train_df = df[(df.index >= train_start) & (df.index < train_end)]
        test_df  = df[(df.index >= test_start)  & (df.index < test_end)]

        if len(train_df) > 100 and len(test_df) > 20:
            windows.append((train_df, test_df, {
                "train_start": str(train_start.date()),
                "train_end":   str(train_end.date()),
                "test_start":  str(test_start.date()),
                "test_end":    str(test_end.date()),
            }))

        start_month += test_months  # roll forward by test window

    logger.info(f"Created {len(windows)} WFO windows")
    return windows


def compute_metrics(equity_curve: list[float], risk_free_rate: float = 0.05) -> dict:
    """
    Compute full set of trading performance metrics from equity curve.
    """
    if len(equity_curve) < 2:
        return {}

    returns = np.diff(equity_curve) / np.array(equity_curve[:-1])
    total_return = (equity_curve[-1] / equity_curve[0]) - 1

    # Annualized
    n_years   = len(equity_curve) / 252
    cagr      = (1 + total_return) ** (1 / max(n_years, 0.01)) - 1

    # Sharpe
    excess    = returns - risk_free_rate / 252
    sharpe    = (excess.mean() / excess.std()) * np.sqrt(252) if excess.std() > 0 else 0

    # Sortino
    neg       = returns[returns < 0]
    sortino   = (excess.mean() / neg.std()) * np.sqrt(252) if len(neg) > 0 and neg.std() > 0 else 0

    # Max Drawdown
    peak      = np.maximum.accumulate(equity_curve)
    drawdowns = (peak - equity_curve) / peak
    max_dd    = float(drawdowns.max())

    # Calmar
    calmar    = cagr / max_dd if max_dd > 0 else 0

    # Win rate
    wins      = (returns > 0).sum()
    win_rate  = wins / len(returns)

    # Profit factor
    gross_wins  = returns[returns > 0].sum()
    gross_losses = abs(returns[returns < 0].sum())
    pf = gross_wins / gross_losses if gross_losses > 0 else np.inf

    return {
        "sharpe":        round(float(sharpe),       3),
        "sortino":       round(float(sortino),      3),
        "calmar":        round(float(calmar),        3),
        "max_drawdown":  round(float(-max_dd * 100),2),
        "cagr":          round(float(cagr * 100),   2),
        "win_rate":      round(float(win_rate * 100),2),
        "profit_factor": round(float(pf),            3),
        "total_return":  round(float(total_return * 100), 2),
    }


def aggregate_wfo_metrics(window_metrics: list[dict]) -> dict:
    """Average metrics across all WFO windows."""
    if not window_metrics:
        return {}
    keys = window_metrics[0].keys()
    return {
        k: round(np.mean([w.get(k, 0) for w in window_metrics]), 3)
        for k in keys
    }


async def run_walk_forward(
    symbol: str,
    price_data: list[dict],
    train_months: int = 36,
    test_months:  int = 6,
    initial_balance: float = 100_000,
) -> WFOResult:
    """
    Execute a full walk-forward optimization run.
    Uses a simple trend-following strategy as baseline.
    In production: replace inner loop with model.train() + model.predict().
    """
    import asyncio
    df = pd.DataFrame(price_data)
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.set_index("timestamp").sort_index()

    windows_data = create_wfo_windows(df, train_months, test_months)
    window_results = []
    all_equity = []

    for i, (train_df, test_df, meta) in enumerate(windows_data):
        await asyncio.sleep(0)  # yield control

        # Simulate a simple strategy on test data
        closes  = test_df["close"].values
        balance = initial_balance
        equity  = [balance]

        for j in range(1, len(closes)):
            ret = (closes[j] - closes[j-1]) / closes[j-1]
            # Trend-following: buy if price > 20-day SMA
            sma = closes[max(0, j-20):j].mean()
            position = 1 if closes[j-1] > sma else 0
            balance *= (1 + position * ret)
            equity.append(balance)

        all_equity.extend(equity)
        metrics = compute_metrics(equity)
        window_results.append(WFOWindow(
            window_id=i+1,
            train_start=meta["train_start"],
            train_end=meta["train_end"],
            test_start=meta["test_start"],
            test_end=meta["test_end"],
            metrics=metrics,
        ))

    # Build equity curve for response
    equity_curve = [
        {"date": f"W{i//len(all_equity)*100:.0f}%", "equity": round(v, 2)}
        for i, v in enumerate(all_equity[::max(1, len(all_equity)//90)])
    ]

    aggregate = aggregate_wfo_metrics([w.metrics for w in window_results])
    return WFOResult(symbol=symbol, windows=window_results, aggregate=aggregate, equity_curve=equity_curve)
