from datetime import datetime, date
from sqlalchemy import Column, Integer, String, Date, DateTime, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from app.database import Base


class Trade(Base):
    __tablename__ = "trades"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    strategy_id = Column(Integer, ForeignKey("strategies.id"), nullable=True)
    symbol = Column(String(50), nullable=False)
    exchange = Column(String(20), nullable=False)
    buy_price = Column(Numeric(12, 2), nullable=False)
    sell_price = Column(Numeric(12, 2), nullable=False)
    quantity = Column(Integer, nullable=False)
    pnl = Column(Numeric(12, 2), nullable=False, default=0)
    pnl_percentage = Column(Numeric(8, 4), nullable=True)
    charges = Column(Numeric(10, 2), nullable=True, default=0)
    trade_date = Column(Date, default=date.today)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", backref="trades")
    strategy = relationship("Strategy", backref="trades")
