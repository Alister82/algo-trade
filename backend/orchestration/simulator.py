"""
backend/orchestration/simulator.py
Paper trading simulator — manages virtual portfolio state.
Used when no live broker is connected.
"""
import asyncio
import random
import logging
from datetime import datetime
from typing import Optional

logger = logging.getLogger(__name__)

SYMBOLS = ["AAPL", "TSLA", "NVDA", "EUR/USD", "GBP/USD", "SPY", "QQQ", "BTC/USD"]
BASE_PRICES = {
    "AAPL": 189.45, "TSLA": 248.12, "NVDA": 875.20,
    "EUR/USD": 1.0842, "GBP/USD": 1.2731,
    "SPY": 524.78, "QQQ": 448.32, "BTC/USD": 67430,
}


class MarketSimulator:
    """
    Simulates real-time market data ticks.
    Produces prices, OHLCV bars, and AI signals for the frontend.
    """
    def __init__(self):
        self.prices     = dict(BASE_PRICES)
        self.portfolio  = {
            "balance":      85_712.50,
            "equity":       104_287.50,
            "daily_pnl":    1_842.30,
            "daily_pnl_pct": 1.84,
            "drawdown_pct":  1.23,
            "open_positions": 3,
            "mode": "paper",
        }
        self.tick_count = 0

    def tick_prices(self) -> dict:
        """Update all prices with random walk."""
        for sym in SYMBOLS:
            drift  = random.gauss(0.00005, 0.001)
            self.prices[sym] = round(self.prices[sym] * (1 + drift), 5)
        self.tick_count += 1
        return {sym: {"price": p, "symbol": sym} for sym, p in self.prices.items()}

    def generate_signal(self) -> dict:
        """Generate a simulated AI trading signal."""
        sym    = random.choice(SYMBOLS)
        action = random.choices(["BUY", "HOLD", "SELL"], weights=[0.3, 0.5, 0.2])[0]
        conf   = round(random.uniform(0.62, 0.95), 3)
        return {
            "id":         f"SIG-{self.tick_count:06d}",
            "symbol":     sym,
            "action":     action,
            "confidence": conf,
            "price":      round(self.prices.get(sym, 200), 4),
            "time":       datetime.utcnow().strftime("%H:%M:%S"),
            "lstm":       round(random.uniform(0.55, 0.92), 3),
            "tft":        round(random.uniform(0.58, 0.94), 3),
            "ppo":        round(random.uniform(0.52, 0.89), 3),
        }

    def update_portfolio(self) -> dict:
        """Drift portfolio metrics slightly each tick."""
        drift = random.gauss(0, 0.002)
        self.portfolio["equity"]        = round(self.portfolio["equity"] * (1 + drift), 2)
        self.portfolio["daily_pnl"]     = round(self.portfolio["equity"] - 100_000, 2)
        self.portfolio["daily_pnl_pct"] = round((self.portfolio["daily_pnl"] / 100_000) * 100, 2)
        self.portfolio["drawdown_pct"]  = round(max(0, random.gauss(1.2, 0.1)), 2)
        return self.portfolio

    async def stream(self, send_fn, price_interval: float = 1.5, signal_interval: float = 4.5):
        """
        Async streaming loop.
        send_fn: async callable(type, data) to push to WebSocket clients.
        """
        price_counter  = 0
        signal_counter = 0

        while True:
            await asyncio.sleep(0.5)
            price_counter  += 0.5
            signal_counter += 0.5

            if price_counter >= price_interval:
                prices = self.tick_prices()
                await send_fn("prices", prices)
                portfolio = self.update_portfolio()
                await send_fn("portfolio", portfolio)
                price_counter = 0

            if signal_counter >= signal_interval:
                signal = self.generate_signal()
                await send_fn("signal", signal)
                signal_counter = 0


# Singleton
simulator = MarketSimulator()
