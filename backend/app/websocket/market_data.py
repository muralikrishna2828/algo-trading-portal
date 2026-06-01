import json
import asyncio
import logging
from typing import Dict, Optional, Set
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.subscriptions: Dict[str, Set[str]] = {}  # client_id -> set of symbols

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
        self.subscriptions[client_id] = set()
        logger.info(f"Client {client_id} connected. Total: {len(self.active_connections)}")
        await self.send_personal(
            client_id,
            {"type": "connected", "message": "Connected to market data stream"},
        )

    def disconnect(self, client_id: str):
        self.active_connections.pop(client_id, None)
        self.subscriptions.pop(client_id, None)
        logger.info(f"Client {client_id} disconnected.")

    async def send_personal(self, client_id: str, data: dict):
        ws = self.active_connections.get(client_id)
        if ws:
            try:
                await ws.send_text(json.dumps(data))
            except Exception as e:
                logger.error(f"Error sending to {client_id}: {e}")
                self.disconnect(client_id)

    async def broadcast(self, data: dict, symbol: Optional[str] = None):
        """Broadcast market data to all subscribed clients."""
        dead_clients = []
        for client_id, ws in self.active_connections.items():
            if symbol:
                if symbol not in self.subscriptions.get(client_id, set()):
                    continue
            try:
                await ws.send_text(json.dumps(data))
            except Exception:
                dead_clients.append(client_id)
        for cid in dead_clients:
            self.disconnect(cid)

    async def handle_message(self, client_id: str, raw: str):
        try:
            msg = json.loads(raw)
        except json.JSONDecodeError:
            await self.send_personal(client_id, {"type": "error", "message": "Invalid JSON"})
            return

        action = msg.get("action")
        symbol = msg.get("symbol", "")

        if action == "subscribe":
            self.subscriptions.setdefault(client_id, set()).add(symbol)
            await self.send_personal(
                client_id,
                {"type": "subscribed", "symbol": symbol},
            )
        elif action == "unsubscribe":
            self.subscriptions.get(client_id, set()).discard(symbol)
            await self.send_personal(
                client_id,
                {"type": "unsubscribed", "symbol": symbol},
            )
        else:
            await self.send_personal(
                client_id,
                {"type": "error", "message": f"Unknown action: {action}"},
            )

    async def relay_upstox_stream(self, access_token: str):
        """Connect to Upstox WebSocket feed and relay to clients."""
        import websockets
        WS_URL = "wss://api.upstox.com/v2/feed/market-data-feed"
        headers = {"Authorization": f"Bearer {access_token}"}
        try:
            async with websockets.connect(WS_URL, extra_headers=headers) as ws:
                logger.info("Connected to Upstox market data feed")
                async for message in ws:
                    try:
                        data = json.loads(message)
                        feeds = data.get("feeds", {})
                        for instrument_key, feed_data in feeds.items():
                            symbol = instrument_key.split("|")[-1] if "|" in instrument_key else instrument_key
                            ltpc = feed_data.get("ff", {}).get("marketFF", {}).get("ltpc", {})
                            payload = {
                                "type": "tick",
                                "symbol": symbol,
                                "instrument_key": instrument_key,
                                "ltp": ltpc.get("ltp"),
                                "close": ltpc.get("cp"),
                                "timestamp": ltpc.get("ltt"),
                            }
                            await self.broadcast(payload, symbol=symbol)
                    except Exception as e:
                        logger.error(f"Error parsing Upstox message: {e}")
        except Exception as e:
            logger.error(f"Upstox WebSocket error: {e}")


manager = ConnectionManager()
