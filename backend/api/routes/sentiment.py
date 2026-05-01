"""
backend/api/routes/sentiment.py
Sentiment REST endpoints.
"""
from fastapi import APIRouter
from sentiment.nlp_engine import get_symbol_sentiment, get_market_sentiment, get_news_feed

SYMBOLS = ["AAPL", "TSLA", "NVDA", "EUR/USD", "GBP/USD", "SPY", "QQQ", "BTC/USD"]
router  = APIRouter(prefix="/api/sentiment", tags=["sentiment"])


@router.get("/all")
async def get_all_sentiment():
    """Sentiment scores for all tracked symbols."""
    return get_market_sentiment(SYMBOLS)


@router.get("/news")
async def get_news(symbol: str = None, limit: int = 10):
    """Latest news items with FinBERT scores."""
    return {"items": get_news_feed(symbol, limit)}


@router.get("/{symbol}")
async def get_sentiment(symbol: str):
    """Sentiment score for a single symbol."""
    return get_symbol_sentiment(symbol)
