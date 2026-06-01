import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Enum, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from app.database import Base


class OrderStatus(str, enum.Enum):
    pending = "pending"
    open = "open"
    complete = "complete"
    cancelled = "cancelled"
    rejected = "rejected"


class TransactionType(str, enum.Enum):
    BUY = "BUY"
    SELL = "SELL"


class OrderType(str, enum.Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"
    SL = "SL"
    SL_M = "SL-M"


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    strategy_id = Column(Integer, ForeignKey("strategies.id"), nullable=True)
    upstox_order_id = Column(String(100), nullable=True, index=True)
    symbol = Column(String(50), nullable=False)
    exchange = Column(String(20), nullable=False)
    transaction_type = Column(Enum(TransactionType), nullable=False)
    quantity = Column(Integer, nullable=False)
    price = Column(Numeric(12, 2), nullable=True)
    trigger_price = Column(Numeric(12, 2), nullable=True)
    order_type = Column(Enum(OrderType), nullable=False, default=OrderType.MARKET)
    product = Column(String(20), nullable=False, default="INTRADAY")
    status = Column(Enum(OrderStatus), default=OrderStatus.pending, nullable=False)
    filled_qty = Column(Integer, default=0)
    avg_price = Column(Numeric(12, 2), nullable=True)
    tag = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", backref="orders")
    strategy = relationship("Strategy", backref="orders")
