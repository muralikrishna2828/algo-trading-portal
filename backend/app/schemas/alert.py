from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import datetime
from app.models.alert import AlertType, AlertCondition


class AlertBase(BaseModel):
    symbol: str
    alert_type: AlertType
    condition: AlertCondition
    value: Decimal
    message: Optional[str] = None


class AlertCreate(AlertBase):
    pass


class AlertUpdate(BaseModel):
    symbol: Optional[str] = None
    alert_type: Optional[AlertType] = None
    condition: Optional[AlertCondition] = None
    value: Optional[Decimal] = None
    message: Optional[str] = None
    is_active: Optional[bool] = None


class AlertResponse(AlertBase):
    id: int
    user_id: int
    is_active: bool
    triggered_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True
