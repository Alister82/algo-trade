"""
backend/core/config.py
Application configuration using Pydantic BaseSettings.
All values can be overridden via environment variables or .env file.
"""
from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    # App
    APP_NAME: str = "AlgoTrade AI"
    VERSION:  str = "1.0.0"
    DEBUG:    bool = True

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # CORS
    ALLOWED_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
    ]

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./algotrade.db"

    # Redis
    REDIS_URL: Optional[str] = None  # "redis://localhost:6379"

    # Broker API keys (paper mode by default)
    ALPACA_API_KEY:    Optional[str] = None
    ALPACA_SECRET_KEY: Optional[str] = None
    ALPACA_BASE_URL:   str = "https://paper-api.alpaca.markets"

    OANDA_API_KEY:     Optional[str] = None
    OANDA_ACCOUNT_ID:  Optional[str] = None
    OANDA_ENV:         str = "practice"  # "practice" or "live"

    MT5_LOGIN:    Optional[int]  = None
    MT5_PASSWORD: Optional[str] = None
    MT5_SERVER:   Optional[str] = None

    # News / Sentiment
    NEWS_API_KEY:  Optional[str] = None
    REDDIT_CLIENT_ID:     Optional[str] = None
    REDDIT_CLIENT_SECRET: Optional[str] = None

    # Trading params
    PAPER_TRADING:           bool  = True
    TRADING_LOOP_ENABLED:    bool  = False          # Set True in .env to start autonomous trading
    DEFAULT_ACCOUNT_BALANCE: float = 100_000.0
    MAX_DAILY_LOSS_PCT:      float = 0.03
    MAX_POSITIONS:           int   = 5
    MAX_POSITION_PCT:        float = 0.02           # Max 2% of equity per trade
    ATR_STOP_MULT:           float = 2.0
    ATR_TP_MULT:             float = 4.0
    MIN_CONFIDENCE:          float = 0.65

    # Model paths
    LSTM_MODEL_PATH: str = "models/saved/lstm_model.pt"
    TFT_MODEL_PATH:  str = "models/saved/tft_model.pt"
    PPO_MODEL_PATH:  str = "models/saved/ppo_agent.zip"

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
