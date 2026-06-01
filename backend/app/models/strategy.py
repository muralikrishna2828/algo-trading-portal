import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Enum, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base


class StrategyStatus(str, enum.Enum):
    draft = "draft"
    active = "active"
    paused = "paused"


class Strategy(Base):
    __tablename__ = "strategies"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    symbol = Column(String(50), nullable=False)
    exchange = Column(String(20), nullable=False, default="NSE")
    strategy_type = Column(String(50), nullable=False, default="intraday")
    entry_rules = Column(JSON, nullable=False, default=list)
    exit_rules = Column(JSON, nullable=False, default=list)
    status = Column(Enum(StrategyStatus), default=StrategyStatus.draft, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", backref="strategies")
