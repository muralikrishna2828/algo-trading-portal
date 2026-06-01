from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from decimal import Decimal
from datetime import date
from typing import Optional
from app.database import get_db
from app.models.trade import Trade
from app.models.order import Order, OrderStatus
from app.models.user import User
from app.api.deps import get_current_user
from app.core.upstox_client import UpstoxClient
from pydantic import BaseModel

router = APIRouter()


class DashboardSummary(BaseModel):
    total_pnl: Decimal
    today_pnl: Decimal
    open_positions: int
    today_trades: int
    total_orders: int
    pending_orders: int
    margin_available: Optional[float] = None
    margin_used: Optional[float] = None


@router.get("/summary", response_model=DashboardSummary)
async def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = date.today()

    trades = db.query(Trade).filter(Trade.user_id == current_user.id).all()
    total_pnl = sum(t.pnl for t in trades) if trades else Decimal("0")
    today_pnl = sum(t.pnl for t in trades if t.trade_date == today) if trades else Decimal("0")
    today_trades = len([t for t in trades if t.trade_date == today])

    all_orders = db.query(Order).filter(Order.user_id == current_user.id).all()
    pending_orders = len([o for o in all_orders if o.status == OrderStatus.pending])

    # Try to get live positions from Upstox
    open_positions = 0
    margin_available = None
    margin_used = None

    if current_user.upstox_access_token:
        try:
            client = UpstoxClient(access_token=current_user.upstox_access_token)
            positions_data = await client.get_positions()
            positions = positions_data.get("data", [])
            open_positions = len([p for p in positions if p.get("quantity", 0) != 0])

            funds_data = await client.get_funds()
            equity = funds_data.get("data", {}).get("equity", {})
            margin_available = equity.get("available_margin")
            margin_used = equity.get("used_margin")
        except Exception:
            pass

    return DashboardSummary(
        total_pnl=total_pnl,
        today_pnl=today_pnl,
        open_positions=open_positions,
        today_trades=today_trades,
        total_orders=len(all_orders),
        pending_orders=pending_orders,
        margin_available=margin_available,
        margin_used=margin_used,
    )
