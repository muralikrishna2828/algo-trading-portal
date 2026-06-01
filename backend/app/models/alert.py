import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from app.database import Base


class AlertType(str, enum.Enum):
    price = "price"
    pnl = "pnl"
    signal = "signal"


class AlertCondition(str, enum.Enum):
    above = "above"
    below = "below"
    equals = "equals"
    crosses_above = "crosses_above"
    crosses_below = "crosses_below"


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    symbol = Column(String(50), nullable=False)
    alert_type = Column(Enum(AlertType), nullable=False)
    condition = Column(Enum(AlertCondition), nullable=False)
    value = Column(Numeric(12, 2), nullable=False)
    message = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    triggered_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", backref="alerts")
