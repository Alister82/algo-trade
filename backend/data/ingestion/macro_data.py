"""
backend/data/ingestion/macro_data.py
FRED (Federal Reserve) + economic calendar data.
"""
import asyncio
import logging
import random
from datetime import datetime, timedelta
from typing import Optional

logger = logging.getLogger(__name__)

FRED_SERIES = {
    "DFF":   "Federal Funds Rate",
    "UNRATE":"Unemployment Rate",
    "CPIAUCSL": "CPI (YoY)",
    "GDP":   "Real GDP",
    "T10Y2Y": "Yield Curve (10y-2y)",
    "VIXCLS": "VIX Index",
    "DXY":   "Dollar Index",
}

UPCOMING_EVENTS = [
    {"event": "FOMC Meeting",    "impact": "HIGH",   "currency": "USD", "hours_from_now": 8  },
    {"event": "CPI Release",     "impact": "HIGH",   "currency": "USD", "hours_from_now": 26 },
    {"event": "NFP Report",      "impact": "HIGH",   "currency": "USD", "hours_from_now": 72 },
    {"event": "ECB Rate Decision","impact":"HIGH",   "currency": "EUR", "hours_from_now": 48 },
    {"event": "GDP Flash Est.",  "impact": "MEDIUM", "currency": "USD", "hours_from_now": 96 },
]


async def fetch_fred_series(series_id: str, limit: int = 60) -> list[dict]:
    """
    Fetch FRED economic data series.
    Falls back to simulated data when FRED API unavailable.
    """
    try:
        import fredapi
        fred = fredapi.Fred()  # uses FRED_API_KEY env var
        s = fred.get_series(series_id, observation_start="2020-01-01")
        return [{"date": str(d), "value": float(v)} for d, v in s.tail(limit).items() if v == v]
    except Exception:
        logger.info(f"[MOCK] Simulating FRED series {series_id}")
        return _simulate_series(series_id, limit)


def _simulate_series(series_id: str, n: int) -> list[dict]:
    starts = {"DFF": 5.25, "UNRATE": 3.9, "CPIAUCSL": 3.1, "T10Y2Y": 0.3, "VIXCLS": 18.4}
    val = starts.get(series_id, 100.0)
    result = []
    for i in range(n, 0, -1):
        val += random.gauss(0, 0.05)
        date = (datetime.utcnow() - timedelta(days=i * 30)).strftime("%Y-%m-%d")
        result.append({"date": date, "value": round(val, 3)})
    return result


def get_upcoming_events(hours_window: int = 24) -> list[dict]:
    """Return economic events within the next N hours."""
    return [e for e in UPCOMING_EVENTS if e["hours_from_now"] <= hours_window]


def is_blackout_window(minutes_buffer: int = 15) -> tuple[bool, Optional[str]]:
    """
    Returns (True, event_name) if within blackout window of a high-impact event.
    """
    for event in UPCOMING_EVENTS:
        hours = event["hours_from_now"]
        mins  = hours * 60
        if mins <= minutes_buffer:
            return True, event["event"]
    return False, None


async def fetch_macro_snapshot() -> dict:
    """Return a snapshot of key macro indicators."""
    return {
        "fed_funds_rate":  5.25,
        "unemployment":    3.9,
        "cpi_yoy":         3.1,
        "yield_curve_10_2": 0.32,
        "vix":             18.4,
        "dxy":             104.2,
        "upcoming_events": UPCOMING_EVENTS[:3],
        "blackout":        is_blackout_window()[0],
        "timestamp":       datetime.utcnow().isoformat(),
    }
