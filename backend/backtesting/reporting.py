"""
backend/backtesting/reporting.py
Performance reporting and tearsheet generation.
"""
import numpy as np
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

try:
    import quantstats as qs
    QS_AVAILABLE = True
except ImportError:
    QS_AVAILABLE = False


def generate_tearsheet(equity_curve: list[float], output_path: str = "tearsheet.html"):
    """Generate QuantStats HTML tearsheet."""
    if not QS_AVAILABLE:
        logger.warning("quantstats not installed. Install: pip install quantstats")
        return None

    import pandas as pd
    returns = pd.Series(equity_curve).pct_change().dropna()
    returns.index = pd.date_range(end=datetime.today(), periods=len(returns), freq="D")
    qs.reports.html(returns, output=output_path, title="AlgoTrade AI Strategy")
    logger.info(f"Tearsheet saved to {output_path}")
    return output_path


def summary_stats(equity_curve: list[float], trades: list[dict] = None) -> dict:
    """Generate a comprehensive summary statistics report."""
    from .walk_forward import compute_metrics
    metrics = compute_metrics(equity_curve)

    if trades:
        winners = [t for t in trades if t.get("pnl", 0) > 0]
        losers  = [t for t in trades if t.get("pnl", 0) < 0]
        avg_win  = np.mean([t["pnl"] for t in winners]) if winners else 0
        avg_loss = abs(np.mean([t["pnl"] for t in losers])) if losers else 0
        expectancy = (metrics.get("win_rate", 50) / 100 * avg_win) - ((1 - metrics.get("win_rate", 50) / 100) * avg_loss)
        metrics["avg_win"]    = round(avg_win,   2)
        metrics["avg_loss"]   = round(avg_loss,  2)
        metrics["expectancy"] = round(expectancy, 2)
        metrics["total_trades"] = len(trades)

    return metrics
