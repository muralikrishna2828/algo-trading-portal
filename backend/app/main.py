from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api import auth, upstox, strategies, orders, trades, alerts, dashboard
from app.websocket.market_data import manager

app = FastAPI(
    title="Algo Trading Portal",
    description="Algorithmic trading platform with Upstox API integration",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(upstox.router, prefix="/api/upstox", tags=["Upstox"])
app.include_router(strategies.router, prefix="/api/strategies", tags=["Strategies"])
app.include_router(orders.router, prefix="/api/orders", tags=["Orders"])
app.include_router(trades.router, prefix="/api/trades", tags=["Trades"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["Alerts"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])


@app.websocket("/ws/market-data/{client_id}")
async def websocket_market_data(websocket: WebSocket, client_id: str):
    await manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Handle subscription messages from client
            await manager.handle_message(client_id, data)
    except WebSocketDisconnect:
        manager.disconnect(client_id)


@app.get("/health")
async def health_check():
    return {"status": "ok", "version": "1.0.0"}
