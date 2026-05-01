"""
backend/data/storage/models.py
SQLAlchemy ORM models for all persistent data.
"""
from sqlalchemy import Column, Integer, Float, String, Boolean, DateTime, JSON, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from ...core.database import Base


class OHLCVBar(Base):
    """Raw market data bars."""
    __tablename__ = "ohlcv_bars"

    id        = Column(Integer, primary_key=True, index=True)
    symbol    = Column(String(20), index=True, nullable=False)
    timeframe = Column(String(10), nullable=False)  # "1m", "5m", "1h", "1d"
    timestamp = Column(DateTime, nullable=False, index=True)
    open      = Column(Float, nullable=False)
    high      = Column(Float, nullable=False)
    low       = Column(Float, nullable=False)
    close     = Column(Float, nullable=False)
    volume    = Column(Float, nullable=False)


class Signal(Base):
    """AI-generated trading signals."""
    __tablename__ = "signals"

    id         = Column(Integer, primary_key=True, index=True)
    signal_id  = Column(String(20), unique=True, index=True)
    timestamp  = Column(DateTime, default=datetime.utcnow, index=True)
    symbol     = Column(String(20), nullable=False)
    action     = Column(String(10), nullable=False)   # BUY/SELL/HOLD
    confidence = Column(Float, nullable=False)
    price      = Column(Float, nullable=False)
    atr        = Column(Float)
    lstm_score = Column(Float)
    tft_score  = Column(Float)
    ppo_score  = Column(Float)
    executed   = Column(Boolean, default=False)


class Trade(Base):
    """Executed trade records."""
    __tablename__ = "trades"

    id          = Column(Integer, primary_key=True, index=True)
    trade_id    = Column(String(20), unique=True, index=True)
    symbol      = Column(String(20), nullable=False)
    direction   = Column(String(10), nullable=False)  # BUY/SELL
    quantity    = Column(Float, nullable=False)
    entry_price = Column(Float, nullable=False)
    exit_price  = Column(Float)
    stop_loss   = Column(Float)
    take_profit = Column(Float)
    pnl         = Column(Float)
    status      = Column(String(20), default="open")  # open/closed/cancelled
    broker      = Column(String(30))
    opened_at   = Column(DateTime, default=datetime.utcnow)
    closed_at   = Column(DateTime)
    signal_id   = Column(String(20), ForeignKey("signals.signal_id"))


class BacktestResult(Base):
    """Walk-forward backtest results."""
    __tablename__ = "backtest_results"

    id           = Column(Integer, primary_key=True, index=True)
    run_id       = Column(String(40), unique=True, index=True)
    symbol       = Column(String(20), nullable=False)
    train_months = Column(Integer)
    test_months  = Column(Integer)
    windows      = Column(Integer)
    sharpe       = Column(Float)
    sortino      = Column(Float)
    calmar       = Column(Float)
    max_drawdown = Column(Float)
    win_rate     = Column(Float)
    profit_factor= Column(Float)
    cagr         = Column(Float)
    equity_curve = Column(JSON)  # list of {date, equity}
    created_at   = Column(DateTime, default=datetime.utcnow)


class SentimentRecord(Base):
    """Sentiment scores per symbol per timestamp."""
    __tablename__ = "sentiment_records"

    id          = Column(Integer, primary_key=True, index=True)
    symbol      = Column(String(20), nullable=False, index=True)
    timestamp   = Column(DateTime, default=datetime.utcnow, index=True)
    news_score  = Column(Float)
    reddit_score= Column(Float)
    combined    = Column(Float)
    article_count = Column(Integer, default=0)
    top_headline = Column(Text)
