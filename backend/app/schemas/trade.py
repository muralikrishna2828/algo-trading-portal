from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import date, datetime


class TradeBase(BaseModel):
    symbol: str
    exchange: str
    buy_price: Decimal
    sell_price: Decimal
    quantity: int
    pnl: Decimal
    pnl_percentage: Optional[Decimal] = None
    charges: Optional[Decimal] = None
    trade_date: date


class TradeCreate(TradeBase):
    strategy_id: Optional[int] = None


class TradeResponse(TradeBase):
    id: int
    user_id: int
    strategy_id: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True


class PnLSummary(BaseModel):
    total_pnl: Decimal
    realized_pnl: Decimal
    today_pnl: Decimal
    total_trades: int
    winning_trades: int
    losing_trades: int
    win_rate: float
