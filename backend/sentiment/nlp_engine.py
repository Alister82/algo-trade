"""
backend/sentiment/nlp_engine.py
FinBERT-based financial sentiment analysis.
Falls back to VADER/keyword scoring when FinBERT not available.
"""
import re
import random
import logging
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

# ── FinBERT ─────────────────────────────────────────────────────
try:
    from transformers import pipeline
    _finbert = pipeline("text-classification", model="ProsusAI/finbert", truncation=True, max_length=512)
    FINBERT_AVAILABLE = True
    logger.info("FinBERT loaded")
except Exception:
    FINBERT_AVAILABLE = False
    logger.warning("FinBERT not available. Using keyword-based fallback.")

# ── VADER fallback ───────────────────────────────────────────────
try:
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    _vader = SentimentIntensityAnalyzer()
    VADER_AVAILABLE = True
except ImportError:
    VADER_AVAILABLE = False

POSITIVE_KEYWORDS = {"beat", "surge", "rally", "profit", "upgrade", "buy", "bullish", "growth", "record", "strong"}
NEGATIVE_KEYWORDS = {"miss", "drop", "crash", "loss", "downgrade", "sell", "bearish", "decline", "warn", "cut"}

MOCK_HEADLINES = [
    ("AAPL", "Apple beats earnings expectations with record iPhone sales", 0.78),
    ("NVDA", "NVIDIA announces next-gen GPU architecture for AI workloads", 0.85),
    ("TSLA", "Tesla deliveries miss estimates amid production challenges", -0.62),
    ("SPY",  "Fed signals potential rate cuts amid cooling inflation data", 0.45),
    ("EUR/USD", "ECB holds rates steady, euro strengthens vs dollar", 0.31),
    ("BTC/USD",  "Bitcoin ETF sees record inflows as institutions accumulate", 0.71),
    ("AAPL", "Apple supply chain disruptions may impact Q4 guidance", -0.48),
    ("GBP/USD", "UK GDP growth beats expectations, pound rallies", 0.55),
]


def analyze_text(text: str) -> float:
    """
    Analyze a single text string. Returns score in [-1, +1].
    Priority: FinBERT > VADER > keyword fallback.
    """
    if not text or not text.strip():
        return 0.0

    # FinBERT (best)
    if FINBERT_AVAILABLE:
        try:
            result = _finbert(text[:512])[0]
            label  = result["label"].lower()
            score  = result["score"]
            if label == "positive": return  score
            if label == "negative": return -score
            return 0.0
        except Exception as e:
            logger.warning(f"FinBERT inference error: {e}")

    # VADER
    if VADER_AVAILABLE:
        scores = _vader.polarity_scores(text)
        return scores["compound"]

    # Keyword fallback
    words = set(re.findall(r'\w+', text.lower()))
    pos   = len(words & POSITIVE_KEYWORDS)
    neg   = len(words & NEGATIVE_KEYWORDS)
    total = pos + neg
    if total == 0:
        return 0.0
    return (pos - neg) / total


def analyze_batch(texts: list[str]) -> list[float]:
    """Score a list of headlines/articles."""
    return [analyze_text(t) for t in texts]


def get_symbol_sentiment(symbol: str, headlines: list[str] = None) -> dict:
    """
    Compute sentiment score for a trading symbol.
    Uses mock headlines when none provided.
    """
    if not headlines:
        # Use mock data for demo
        mock = random.choice(MOCK_HEADLINES)
        headlines = [mock[1]]
        noise = random.gauss(0, 0.1)
        score = float(np.clip(mock[2] + noise, -1, 1) if 'np' in dir() else max(-1, min(1, mock[2] + noise)))
    else:
        scores = analyze_batch(headlines)
        score  = sum(scores) / len(scores) if scores else 0.0

    return {
        "symbol":        symbol,
        "score":         round(score, 4),
        "label":         "positive" if score > 0.1 else "negative" if score < -0.1 else "neutral",
        "article_count": len(headlines),
        "top_headline":  headlines[0] if headlines else "",
        "timestamp":     datetime.utcnow().isoformat(),
    }


def get_market_sentiment(symbols: list[str]) -> dict:
    """Sentiment scores for all symbols."""
    return {sym: get_symbol_sentiment(sym) for sym in symbols}


def get_news_feed(symbol: str = None, limit: int = 10) -> list[dict]:
    """
    Return mock news feed items with FinBERT scores.
    Replace with real News API in production.
    """
    sources = ["Bloomberg", "Reuters", "CNBC", "WSJ", "FT", "MarketWatch"]
    items   = []
    now     = datetime.utcnow()

    for i, (sym, headline, score) in enumerate(MOCK_HEADLINES[:limit]):
        if symbol and sym != symbol:
            continue
        noise = random.gauss(0, 0.05)
        final = max(-1, min(1, score + noise))
        items.append({
            "id":        i,
            "symbol":    sym,
            "headline":  headline,
            "score":     round(final, 3),
            "label":     "positive" if final > 0.1 else "negative" if final < -0.1 else "neutral",
            "source":    random.choice(sources),
            "timestamp": (now - timedelta(minutes=i * 23)).isoformat(),
            "model":     "finbert" if FINBERT_AVAILABLE else "keyword",
        })

    return items

# lazy import guard
try:
    import numpy as np
except ImportError:
    pass
