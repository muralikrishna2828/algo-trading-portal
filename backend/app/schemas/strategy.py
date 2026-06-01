from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime
from app.models.strategy import StrategyStatus


class StrategyBase(BaseModel):
    name: str
    description: Optional[str] = None
    symbol: str
    exchange: str = "NSE"
    strategy_type: str = "intraday"
    entry_rules: List[Any] = []
    exit_rules: List[Any] = []


class StrategyCreate(StrategyBase):
    pass


class StrategyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    symbol: Optional[str] = None
    exchange: Optional[str] = None
    strategy_type: Optional[str] = None
    entry_rules: Optional[List[Any]] = None
    exit_rules: Optional[List[Any]] = None
    status: Optional[StrategyStatus] = None


class StrategyResponse(StrategyBase):
    id: int
    user_id: int
    status: StrategyStatus
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
