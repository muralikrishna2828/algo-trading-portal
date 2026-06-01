from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_user, require_trader_or_admin
from app.core.upstox_client import UpstoxClient
from app.schemas.order import OrderCreate
from pydantic import BaseModel

router = APIRouter()


class PlaceOrderRequest(BaseModel):
    symbol: str
    exchange: str
    transaction_type: str
    quantity: int
    order_type: str = "MARKET"
    product: str = "INTRADAY"
    price: Optional[float] = None
    trigger_price: Optional[float] = None
    tag: Optional[str] = None


@router.get("/auth-url")
def get_auth_url(current_user: User = Depends(get_current_user)):
    client = UpstoxClient()
    url = client.get_auth_url(state=str(current_user.id))
    return {"auth_url": url}


@router.get("/callback")
async def upstox_callback(
    code: str = Query(...),
    state: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    client = UpstoxClient()
    try:
        token_data = await client.exchange_code_for_token(code)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Token exchange failed: {str(e)}")

    access_token = token_data.get("access_token")
    if state:
        user = db.query(User).filter(User.id == int(state)).first()
        if user:
            user.upstox_access_token = access_token
            db.commit()

    return {"message": "Upstox connected successfully", "access_token": access_token}


@router.get("/profile")
async def get_profile(current_user: User = Depends(get_current_user)):
    if not current_user.upstox_access_token:
        raise HTTPException(status_code=400, detail="Upstox not connected. Please authenticate.")
    client = UpstoxClient(access_token=current_user.upstox_access_token)
    try:
        return await client.get_profile()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Upstox API error: {str(e)}")


@router.get("/holdings")
async def get_holdings(current_user: User = Depends(get_current_user)):
    if not current_user.upstox_access_token:
        raise HTTPException(status_code=400, detail="Upstox not connected.")
    client = UpstoxClient(access_token=current_user.upstox_access_token)
    try:
        return await client.get_holdings()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Upstox API error: {str(e)}")


@router.get("/positions")
async def get_positions(current_user: User = Depends(get_current_user)):
    if not current_user.upstox_access_token:
        raise HTTPException(status_code=400, detail="Upstox not connected.")
    client = UpstoxClient(access_token=current_user.upstox_access_token)
    try:
        return await client.get_positions()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Upstox API error: {str(e)}")


@router.get("/orders")
async def get_orders(current_user: User = Depends(get_current_user)):
    if not current_user.upstox_access_token:
        raise HTTPException(status_code=400, detail="Upstox not connected.")
    client = UpstoxClient(access_token=current_user.upstox_access_token)
    try:
        return await client.get_orders()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Upstox API error: {str(e)}")


@router.post("/place-order")
async def place_order(
    order: PlaceOrderRequest,
    current_user: User = Depends(require_trader_or_admin),
):
    if not current_user.upstox_access_token:
        raise HTTPException(status_code=400, detail="Upstox not connected.")
    client = UpstoxClient(access_token=current_user.upstox_access_token)
    instrument_key = f"{order.exchange}_EQ|{order.symbol}"
    order_data = {
        "quantity": order.quantity,
        "product": order.product,
        "validity": "DAY",
        "price": order.price or 0,
        "tag": order.tag or "algo-portal",
        "instrument_token": instrument_key,
        "order_type": order.order_type,
        "transaction_type": order.transaction_type,
        "disclosed_quantity": 0,
        "trigger_price": order.trigger_price or 0,
        "is_amo": False,
    }
    try:
        return await client.place_order(order_data)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Order placement failed: {str(e)}")


@router.delete("/cancel-order/{order_id}")
async def cancel_order(
    order_id: str,
    current_user: User = Depends(require_trader_or_admin),
):
    if not current_user.upstox_access_token:
        raise HTTPException(status_code=400, detail="Upstox not connected.")
    client = UpstoxClient(access_token=current_user.upstox_access_token)
    try:
        return await client.cancel_order(order_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Cancel order failed: {str(e)}")


@router.get("/funds")
async def get_funds(current_user: User = Depends(get_current_user)):
    if not current_user.upstox_access_token:
        raise HTTPException(status_code=400, detail="Upstox not connected.")
    client = UpstoxClient(access_token=current_user.upstox_access_token)
    try:
        return await client.get_funds()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Upstox API error: {str(e)}")
