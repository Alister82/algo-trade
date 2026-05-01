"""
backend/api/websocket.py
WebSocket server — exposes a global broadcast function that any
backend module (TradingLoop, price feed, etc.) can call to push
real-time updates to all connected frontend clients.
"""
import asyncio
import json
import logging
from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Thread-safe manager for active WebSocket connections."""

    def __init__(self):
        self.active: list[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)
        logger.info(f"WS client connected. Total clients: {len(self.active)}")

    def disconnect(self, ws: WebSocket):
        self.active = [c for c in self.active if c is not ws]
        logger.info(f"WS client disconnected. Total clients: {len(self.active)}")

    async def broadcast(self, msg_type: str, data):
        """Broadcast a typed message to all connected clients."""
        if not self.active:
            return
        payload = json.dumps({"type": msg_type, "data": data}, default=str)
        dead = []
        for ws in self.active:
            try:
                await ws.send_text(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)


# ── Global singleton — imported by TradingLoop to push updates ──
manager = ConnectionManager()


async def broadcast(msg_type: str, data):
    """
    Module-level helper so TradingLoop can do:
        from api.websocket import broadcast
        await broadcast("signal", {...})
    """
    await manager.broadcast(msg_type, data)


async def websocket_endpoint(ws: WebSocket):
    """
    FastAPI WebSocket handler.
    Accepts client connection and keeps it alive.
    All data is pushed FROM the server via broadcast().
    """
    await manager.connect(ws)
    try:
        while True:
            # Listen for client commands (e.g. subscribe/unsubscribe)
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
                if msg.get("type") == "ping":
                    await ws.send_text(json.dumps({"type": "pong"}))
                elif msg.get("type") == "subscribe":
                    await ws.send_text(json.dumps({
                        "type": "ack",
                        "data": {"subscribed": msg.get("symbol")}
                    }))
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.debug(f"WS error: {e}")
    finally:
        manager.disconnect(ws)
