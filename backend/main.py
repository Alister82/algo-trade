"""
backend/main.py — AlgoTrade AI  (Real Mode)
FastAPI application entrypoint.
Starts the real autonomous TradingLoop on startup.
All simulation code has been removed.
"""
import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from core.config import settings
from api.websocket import websocket_endpoint

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(name)-28s  %(levelname)s  %(message)s",
)
logger = logging.getLogger("main")


# ── Lifespan ──────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"🚀  {settings.APP_NAME} v{settings.VERSION}  —  REAL mode starting")

    # Import here so env vars are loaded first
    from orchestration.main_loop import trading_loop

    if settings.TRADING_LOOP_ENABLED:
        asyncio.create_task(trading_loop.start())
        logger.info("✅  TradingLoop started")
    else:
        logger.warning(
            "⚠️  TradingLoop is DISABLED. "
            "Set TRADING_LOOP_ENABLED=True in backend/.env to enable autonomous trading."
        )

    yield
    trading_loop.stop()
    logger.info("Shutdown complete")


# ── App ───────────────────────────────────────────────────────
app = FastAPI(
    title="AlgoTrade AI",
    description=(
        "Production-grade AI algorithmic trading system.\n\n"
        "Set `TRADING_LOOP_ENABLED=True` in `backend/.env` to start autonomous trading."
    ),
    version=settings.VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── API Routers ───────────────────────────────────────────────
from api.routes.market    import router as market_router
from api.routes.portfolio import router as portfolio_router
from api.routes.signals   import router as signals_router
from api.routes.risk      import router as risk_router
from api.routes.backtest  import router as backtest_router
from api.routes.sentiment import router as sentiment_router

app.include_router(market_router)
app.include_router(portfolio_router)
app.include_router(signals_router)
app.include_router(risk_router)
app.include_router(backtest_router)
app.include_router(sentiment_router)


# ── WebSocket ─────────────────────────────────────────────────
@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    await websocket_endpoint(ws)


# ── System endpoints ──────────────────────────────────────────
@app.get("/", tags=["system"])
async def root():
    from orchestration.main_loop import trading_loop
    return {
        "name":    settings.APP_NAME,
        "version": settings.VERSION,
        "mode":    "paper" if settings.PAPER_TRADING else "live",
        "loop":    trading_loop.status,
        "docs":    "/docs",
    }


@app.get("/health", tags=["system"])
async def health():
    return {"status": "ok"}


@app.post("/api/loop/start", tags=["system"])
async def start_loop():
    """Manually start the trading loop (if stopped)."""
    from orchestration.main_loop import trading_loop
    if not trading_loop.running:
        asyncio.create_task(trading_loop.start())
        return {"status": "started"}
    return {"status": "already running"}


@app.post("/api/loop/stop", tags=["system"])
async def stop_loop():
    """Manually stop the trading loop."""
    from orchestration.main_loop import trading_loop
    trading_loop.stop()
    return {"status": "stopped"}


@app.get("/api/loop/status", tags=["system"])
async def loop_status():
    from orchestration.main_loop import trading_loop
    return trading_loop.status


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=False,       # Don't reload in production mode
        workers=1,          # Single worker for asyncio
    )
