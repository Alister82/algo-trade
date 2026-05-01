"""
backend/features/technical_indicators.py
80+ technical indicators using pandas-ta.
Produces a feature DataFrame from OHLCV input.
"""
import pandas as pd
import numpy as np
import logging

logger = logging.getLogger(__name__)

try:
    import pandas_ta as ta
    TA_AVAILABLE = True
except ImportError:
    TA_AVAILABLE = False
    logger.warning("pandas-ta not installed. Using manual indicator calculations.")


def compute_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute all technical indicators from OHLCV DataFrame.

    Input columns: open, high, low, close, volume
    Returns enriched DataFrame with 80+ features.
    """
    df = df.copy()
    df.columns = [c.lower() for c in df.columns]

    if TA_AVAILABLE:
        return _compute_with_pandas_ta(df)
    else:
        return _compute_manual(df)


def _compute_with_pandas_ta(df: pd.DataFrame) -> pd.DataFrame:
    """Full indicator suite using pandas-ta."""

    # ── Trend ──────────────────────────────────────────────────
    df.ta.ema(length=9,   append=True)
    df.ta.ema(length=21,  append=True)
    df.ta.ema(length=50,  append=True)
    df.ta.ema(length=200, append=True)
    df.ta.sma(length=20,  append=True)
    df.ta.sma(length=50,  append=True)
    df.ta.wma(length=20,  append=True)
    df.ta.dema(length=20, append=True)  # Double EMA
    df.ta.tema(length=20, append=True)  # Triple EMA
    df.ta.vwma(length=20, append=True)  # Volume-weighted MA

    # ── Momentum ───────────────────────────────────────────────
    df.ta.rsi(length=14,  append=True)
    df.ta.rsi(length=7,   append=True)
    df.ta.rsi(length=21,  append=True)
    df.ta.stoch(append=True)            # %K, %D
    df.ta.stochrsi(append=True)
    df.ta.macd(append=True)             # MACD, signal, hist
    df.ta.cci(length=20,  append=True)
    df.ta.willr(length=14, append=True)
    df.ta.roc(length=10,  append=True)
    df.ta.mom(length=10,  append=True)
    df.ta.tsi(append=True)              # True Strength Index
    df.ta.ppo(append=True)              # Pct Price Oscillator

    # ── Volatility ─────────────────────────────────────────────
    df.ta.atr(length=14,  append=True)
    df.ta.atr(length=7,   append=True)
    df.ta.bbands(length=20, append=True)  # upper, mid, lower, bandwidth
    df.ta.kc(append=True)               # Keltner Channel
    df.ta.donchian(append=True)
    df.ta.natr(length=14, append=True)  # Normalized ATR
    df.ta.hvol(append=True)             # Historical Volatility

    # ── Volume ─────────────────────────────────────────────────
    df.ta.obv(append=True)              # On-Balance Volume
    df.ta.vwap(append=True)
    df.ta.cmf(append=True)              # Chaikin Money Flow
    df.ta.mfi(append=True)              # Money Flow Index
    df.ta.ad(append=True)               # Accumulation/Distribution
    df.ta.adosc(append=True)
    df.ta.efi(append=True)              # Elder Force Index

    # ── Trend strength ─────────────────────────────────────────
    df.ta.adx(length=14, append=True)   # ADX + DI+/DI-
    df.ta.aroon(append=True)
    df.ta.psar(append=True)             # Parabolic SAR

    # ── Derived features ───────────────────────────────────────
    df["price_vs_ema9"]   = (df["close"] - df.get("EMA_9",   df["close"])) / df["close"]
    df["price_vs_ema21"]  = (df["close"] - df.get("EMA_21",  df["close"])) / df["close"]
    df["price_vs_ema200"] = (df["close"] - df.get("EMA_200", df["close"])) / df["close"]
    df["ema_crossover"]   = df.get("EMA_9", 0) - df.get("EMA_21", 0)
    df["close_return"]    = df["close"].pct_change()
    df["log_return"]      = np.log(df["close"] / df["close"].shift(1))
    df["vol_5d"]          = df["close_return"].rolling(5).std()
    df["vol_20d"]         = df["close_return"].rolling(20).std()
    df["vol_ratio"]       = df["vol_5d"] / df["vol_20d"].replace(0, np.nan)
    df["gap"]             = (df["open"] - df["close"].shift(1)) / df["close"].shift(1)
    df["candle_body"]     = (df["close"] - df["open"]).abs() / df["open"]
    df["upper_shadow"]    = (df["high"]  - df[["open","close"]].max(axis=1)) / df["open"]
    df["lower_shadow"]    = (df[["open","close"]].min(axis=1) - df["low"])   / df["open"]
    df["vol_change"]      = df["volume"].pct_change()

    return df.dropna()


def _compute_manual(df: pd.DataFrame) -> pd.DataFrame:
    """Manual fallback: core indicators without pandas-ta."""
    c, h, l, v = df["close"], df["high"], df["low"], df["volume"]

    # EMAs
    for p in [9, 21, 50, 200]:
        df[f"ema_{p}"] = c.ewm(span=p, adjust=False).mean()

    # RSI
    delta = c.diff()
    gain  = delta.clip(lower=0).rolling(14).mean()
    loss  = (-delta.clip(upper=0)).rolling(14).mean()
    rs    = gain / loss.replace(0, np.nan)
    df["rsi_14"] = 100 - (100 / (1 + rs))

    # MACD
    ema12 = c.ewm(span=12, adjust=False).mean()
    ema26 = c.ewm(span=26, adjust=False).mean()
    df["macd"]        = ema12 - ema26
    df["macd_signal"] = df["macd"].ewm(span=9, adjust=False).mean()
    df["macd_hist"]   = df["macd"] - df["macd_signal"]

    # ATR
    tr = pd.concat([h - l, (h - c.shift()).abs(), (l - c.shift()).abs()], axis=1).max(axis=1)
    df["atr_14"] = tr.rolling(14).mean()

    # Bollinger Bands
    sma20 = c.rolling(20).mean()
    std20 = c.rolling(20).std()
    df["bb_upper"] = sma20 + 2 * std20
    df["bb_lower"] = sma20 - 2 * std20
    df["bb_width"] = (df["bb_upper"] - df["bb_lower"]) / sma20

    # OBV
    obv = (np.sign(c.diff()) * v).cumsum()
    df["obv"] = obv

    # Returns
    df["close_return"] = c.pct_change()
    df["log_return"]   = np.log(c / c.shift(1))
    df["vol_20d"]      = df["close_return"].rolling(20).std()

    return df.dropna()


def get_feature_names(df: pd.DataFrame) -> list[str]:
    """Return non-OHLCV feature column names."""
    base = {"open", "high", "low", "close", "volume", "symbol", "timestamp", "date", "datetime"}
    return [c for c in df.columns if c.lower() not in base]
