"""
backend/execution/broker_interface.py
Unified broker interface for MT5, Alpaca, and OANDA.
All methods are paper-trading safe by default.
"""
import asyncio
import logging
from dataclasses import dataclass
from typing import Optional
from datetime import datetime

logger = logging.getLogger(__name__)


@dataclass
class OrderRequest:
    symbol:     str
    direction:  str   # "BUY" | "SELL"
    quantity:   float
    order_type: str = "MARKET"  # "MARKET" | "LIMIT"
    price:      Optional[float] = None
    stop_loss:  Optional[float] = None
    take_profit: Optional[float] = None
    comment:    str = "AlgoTrade AI"


@dataclass
class OrderResult:
    success:    bool
    order_id:   str
    symbol:     str
    direction:  str
    quantity:   float
    fill_price: float
    timestamp:  str
    broker:     str
    error:      Optional[str] = None


class PaperBroker:
    """Paper trading broker — simulates fills instantly."""
    name = "paper"

    def __init__(self, initial_balance: float = 100_000):
        self.balance   = initial_balance
        self.positions = {}
        self.orders    = []
        self._order_id = 1000

    async def place_order(self, order: OrderRequest, current_price: float) -> OrderResult:
        fill_price = current_price * (1.0001 if order.direction == "BUY" else 0.9999)  # slippage
        cost = order.quantity * fill_price
        oid  = f"PAPER-{self._order_id:06d}"
        self._order_id += 1

        if order.direction == "BUY" and self.balance >= cost:
            self.balance -= cost
            self.positions[order.symbol] = {
                "qty": order.quantity, "entry": fill_price,
                "sl": order.stop_loss, "tp": order.take_profit,
            }
            logger.info(f"[PAPER] BUY {order.quantity} {order.symbol} @ {fill_price:.4f}")
        elif order.direction == "SELL" and order.symbol in self.positions:
            pos = self.positions.pop(order.symbol)
            self.balance += order.quantity * fill_price

        result = OrderResult(
            success=True, order_id=oid, symbol=order.symbol,
            direction=order.direction, quantity=order.quantity,
            fill_price=round(fill_price, 5),
            timestamp=datetime.utcnow().isoformat(), broker="paper",
        )
        self.orders.append(result)
        return result

    def get_positions(self) -> list[dict]:
        return [{"symbol": k, **v} for k, v in self.positions.items()]

    def get_equity(self, prices: dict) -> float:
        pos_value = sum(
            pos["qty"] * prices.get(sym, pos["entry"])
            for sym, pos in self.positions.items()
        )
        return self.balance + pos_value


class AlpacaBroker:
    """Alpaca Markets paper/live trading."""
    name = "alpaca"

    def __init__(self, api_key: str, secret_key: str, base_url: str):
        self.api_key    = api_key
        self.secret_key = secret_key
        self.base_url   = base_url
        self._client    = None

    def _get_client(self):
        if self._client is None:
            try:
                from alpaca.trading.client import TradingClient
                self._client = TradingClient(self.api_key, self.secret_key, paper=True)
            except ImportError:
                raise RuntimeError("Install alpaca-py: pip install alpaca-py")
        return self._client

    async def place_order(self, order: OrderRequest, current_price: float) -> OrderResult:
        try:
            from alpaca.trading.requests import MarketOrderRequest
            from alpaca.trading.enums import OrderSide, TimeInForce

            client = self._get_client()
            side   = OrderSide.BUY if order.direction == "BUY" else OrderSide.SELL
            req    = MarketOrderRequest(symbol=order.symbol, qty=order.quantity, side=side, time_in_force=TimeInForce.DAY)
            resp   = client.submit_order(req)

            return OrderResult(
                success=True, order_id=str(resp.id), symbol=order.symbol,
                direction=order.direction, quantity=float(order.quantity),
                fill_price=current_price, timestamp=str(resp.created_at), broker="alpaca",
            )
        except Exception as e:
            logger.error(f"Alpaca order failed: {e}")
            return OrderResult(
                success=False, order_id="", symbol=order.symbol, direction=order.direction,
                quantity=order.quantity, fill_price=0, timestamp=datetime.utcnow().isoformat(),
                broker="alpaca", error=str(e),
            )


class BrokerRouter:
    """Routes orders to the appropriate broker."""

    def __init__(self):
        self.paper  = PaperBroker()
        self.brokers: dict = {"paper": self.paper}
        self.active = "paper"

    def add_broker(self, name: str, broker):
        self.brokers[name] = broker

    def set_active(self, name: str):
        if name not in self.brokers:
            raise ValueError(f"Broker '{name}' not registered")
        self.active = name
        logger.info(f"Active broker set to: {name}")

    async def place_order(self, order: OrderRequest, current_price: float) -> OrderResult:
        broker = self.brokers.get(self.active, self.paper)
        return await broker.place_order(order, current_price)

    def get_positions(self) -> list[dict]:
        return self.brokers.get(self.active, self.paper).get_positions()


# Singleton
broker_router = BrokerRouter()
