from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import datetime
from app.models.order import OrderStatus, TransactionType, OrderType


class OrderBase(BaseModel):
    symbol: str
    exchange: str
    transaction_type: TransactionType
    quantity: int
    price: Optional[Decimal] = None
    trigger_price: Optional[Decimal] = None
    order_type: OrderType = OrderType.MARKET
    product: str = "INTRADAY"
    tag: Optional[str] = None


class OrderCreate(OrderBase):
    strategy_id: Optional[int] = None


class OrderResponse(OrderBase):
    id: int
    user_id: int
    strategy_id: Optional[int]
    upstox_order_id: Optional[str]
    status: OrderStatus
    filled_qty: int
    avg_price: Optional[Decimal]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
