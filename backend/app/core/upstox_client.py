from typing import Optional, Dict, Any, List
import httpx
from app.config import settings


class UpstoxClient:
    BASE_URL = settings.UPSTOX_BASE_URL
    AUTH_URL = "https://api.upstox.com/v2/login/authorization/dialog"
    TOKEN_URL = "https://api.upstox.com/v2/login/authorization/token"

    def __init__(self, access_token: Optional[str] = None):
        self.access_token = access_token
        self.headers = {
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        if access_token:
            self.headers["Authorization"] = f"Bearer {access_token}"

    def get_auth_url(self, state: str = "") -> str:
        params = (
            f"client_id={settings.UPSTOX_API_KEY}"
            f"&redirect_uri={settings.UPSTOX_REDIRECT_URI}"
            f"&response_type=code"
            f"&state={state}"
        )
        return f"{self.AUTH_URL}?{params}"

    async def exchange_code_for_token(self, code: str) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                self.TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.UPSTOX_API_KEY,
                    "client_secret": settings.UPSTOX_API_SECRET,
                    "redirect_uri": settings.UPSTOX_REDIRECT_URI,
                    "grant_type": "authorization_code",
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            response.raise_for_status()
            return response.json()

    async def get_profile(self) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/profile",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def get_holdings(self) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/portfolio/long-term-holdings",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def get_positions(self) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/portfolio/short-term-positions",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def get_orders(self) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/order/retrieve-all",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def place_order(self, order_data: Dict[str, Any]) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.BASE_URL}/order/place",
                json=order_data,
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def cancel_order(self, order_id: str) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{self.BASE_URL}/order/cancel",
                params={"order_id": order_id},
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def get_market_quote(self, instrument_keys: List[str]) -> Dict[str, Any]:
        keys = ",".join(instrument_keys)
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/market-quote/quotes",
                params={"instrument_key": keys},
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def get_funds(self) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/user/get-funds-and-margin",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def get_trade_history(self) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/order/trades/get-trades-for-day",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()
