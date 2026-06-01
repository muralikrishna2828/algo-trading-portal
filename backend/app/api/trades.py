from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from decimal import Decimal
from datetime import date
from app.database import get_db
from app.models.trade import Trade
from app.models.user import User
from app.schemas.trade import TradeResponse, PnLSummary
from app.api.deps import get_current_user

router = APIRouter()


@router.get("/", response_model=List[TradeResponse])
def list_trades(
    skip: int = 0,
    limit: int = 100,
    strategy_id: Optional[int] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Trade).filter(Trade.user_id == current_user.id)
    if strategy_id:
        query = query.filter(Trade.strategy_id == strategy_id)
    if from_date:
        query = query.filter(Trade.trade_date >= from_date)
    if to_date:
        query = query.filter(Trade.trade_date <= to_date)
    return query.order_by(Trade.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/pnl-summary", response_model=PnLSummary)
def get_pnl_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trades = db.query(Trade).filter(Trade.user_id == current_user.id).all()
    today = date.today()
    total_pnl = sum(t.pnl for t in trades) if trades else Decimal("0")
    today_pnl = sum(t.pnl for t in trades if t.trade_date == today) if trades else Decimal("0")
    winning = [t for t in trades if t.pnl > 0]
    losing = [t for t in trades if t.pnl < 0]
    win_rate = (len(winning) / len(trades) * 100) if trades else 0.0
    return PnLSummary(
        total_pnl=total_pnl,
        realized_pnl=total_pnl,
        today_pnl=today_pnl,
        total_trades=len(trades),
        winning_trades=len(winning),
        losing_trades=len(losing),
        win_rate=win_rate,
    )
