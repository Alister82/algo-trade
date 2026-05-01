"""
backend/features/sentiment_features.py
Combines FinBERT news + Reddit sentiment into feature vectors.
"""
import numpy as np
import logging
from datetime import datetime

logger = logging.getLogger(__name__)


def build_sentiment_features(symbol: str, news_score: float, reddit_score: float,
                              prev_scores: list[float] = None) -> dict:
    """
    Build a dictionary of sentiment features for a given symbol.
    Used as additional inputs to the LSTM/TFT model.
    """
    # Weighted combination (news higher weight for equities)
    combined = 0.65 * news_score + 0.35 * reddit_score

    # Momentum: change in sentiment from previous readings
    if prev_scores and len(prev_scores) >= 2:
        sent_momentum = combined - np.mean(prev_scores[-3:])
        sent_volatility = float(np.std(prev_scores[-10:])) if len(prev_scores) >= 10 else 0.0
    else:
        sent_momentum = 0.0
        sent_volatility = 0.0

    # Discretize for categorical use
    if combined > 0.3:
        regime = 1    # bullish
    elif combined < -0.3:
        regime = -1   # bearish
    else:
        regime = 0    # neutral

    return {
        "symbol":           symbol,
        "news_score":       round(news_score,  4),
        "reddit_score":     round(reddit_score, 4),
        "combined_score":   round(combined,    4),
        "sent_momentum":    round(sent_momentum, 4),
        "sent_volatility":  round(sent_volatility, 4),
        "sentiment_regime": regime,
        "timestamp":        datetime.utcnow().isoformat(),
    }


def sentiment_to_feature_vector(features: dict) -> np.ndarray:
    """Convert sentiment feature dict to numpy array for model input."""
    return np.array([
        features["news_score"],
        features["reddit_score"],
        features["combined_score"],
        features["sent_momentum"],
        features["sent_volatility"],
        float(features["sentiment_regime"]),
    ], dtype=np.float32)
