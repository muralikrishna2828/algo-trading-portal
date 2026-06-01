import logging
from typing import Any, Dict, List
from app.celery_app import celery_app
from app.database import SessionLocal
from app.models.strategy import Strategy, StrategyStatus
from app.models.order import Order, OrderType, TransactionType, OrderStatus
from app.models.user import User
from app.core.upstox_client import UpstoxClient
import asyncio

logger = logging.getLogger(__name__)


def evaluate_condition(rule: Dict[str, Any], market_data: Dict[str, Any]) -> bool:
    """Evaluate a single rule condition against market data."""
    indicator = rule.get("indicator", "price")
    operator = rule.get("operator", ">")
    value = float(rule.get("value", 0))

    if indicator == "price":
        current = float(market_data.get("ltp", 0))
    elif indicator == "volume":
        current = float(market_data.get("volume", 0))
    else:
        current = float(market_data.get(indicator, 0))

    if operator == ">":
        return current > value
    elif operator == "<":
        return current < value
    elif operator == ">=":
        return current >= value
    elif operator == "<=":
        return current <= value
    elif operator == "==":
        return current == value
    return False


def check_entry_conditions(entry_rules: List[Dict], market_data: Dict) -> bool:
    """All entry rules must be satisfied."""
    if not entry_rules:
        return False
    return all(evaluate_condition(rule, market_data) for rule in entry_rules)


def check_exit_conditions(exit_rules: List[Dict], market_data: Dict) -> bool:
    """Any exit rule being satisfied triggers an exit."""
    if not exit_rules:
        return False
    return any(evaluate_condition(rule, market_data) for rule in exit_rules)


@celery_app.task(name="app.tasks.strategy_executor.evaluate_strategy")
def evaluate_strategy(strategy_id: int):
    """Evaluate a single strategy and place orders if conditions are met."""
    db = SessionLocal()
    try:
        strategy = db.query(Strategy).filter(
            Strategy.id == strategy_id,
            Strategy.status == StrategyStatus.active,
        ).first()
        if not strategy:
            return {"status": "skipped", "reason": "Strategy not found or not active"}

        user = db.query(User).filter(User.id == strategy.user_id).first()
        if not user or not user.upstox_access_token:
            return {"status": "skipped", "reason": "User has no Upstox token"}

        client = UpstoxClient(access_token=user.upstox_access_token)
        loop = asyncio.new_event_loop()
        try:
            instrument_key = f"{strategy.exchange}_EQ|{strategy.symbol}"
            quote_data = loop.run_until_complete(
                client.get_market_quote([instrument_key])
            )
        finally:
            loop.close()

        feeds = quote_data.get("data", {})
        market_data = feeds.get(instrument_key, {})
        if not market_data:
            return {"status": "skipped", "reason": "No market data available"}

        ltp = market_data.get("last_price", 0)
        volume = market_data.get("volume", 0)
        data = {"ltp": ltp, "volume": volume}

        # Check if we should enter a position
        if check_entry_conditions(strategy.entry_rules, data):
            order = Order(
                user_id=strategy.user_id,
                strategy_id=strategy.id,
                symbol=strategy.symbol,
                exchange=strategy.exchange,
                transaction_type=TransactionType.BUY,
                quantity=strategy.entry_rules[0].get("quantity", 1) if strategy.entry_rules else 1,
                order_type=OrderType.MARKET,
                product="INTRADAY",
                status=OrderStatus.pending,
                tag=f"strategy-{strategy.id}",
            )

            loop2 = asyncio.new_event_loop()
            try:
                order_data = {
                    "quantity": order.quantity,
                    "product": order.product,
                    "validity": "DAY",
                    "price": 0,
                    "tag": order.tag,
                    "instrument_token": f"{strategy.exchange}_EQ|{strategy.symbol}",
                    "order_type": "MARKET",
                    "transaction_type": "BUY",
                    "disclosed_quantity": 0,
                    "trigger_price": 0,
                    "is_amo": False,
                }
                result = loop2.run_until_complete(client.place_order(order_data))
                order.upstox_order_id = result.get("data", {}).get("order_id")
                order.status = OrderStatus.open
            except Exception as e:
                logger.error(f"Order placement failed: {e}")
            finally:
                loop2.close()

            db.add(order)
            db.commit()
            return {"status": "order_placed", "strategy_id": strategy_id}

        return {"status": "conditions_not_met", "strategy_id": strategy_id}

    except Exception as e:
        logger.error(f"Strategy evaluation error: {e}")
        return {"status": "error", "error": str(e)}
    finally:
        db.close()


@celery_app.task(name="app.tasks.strategy_executor.evaluate_all_strategies")
def evaluate_all_strategies():
    """Evaluate all active strategies."""
    db = SessionLocal()
    try:
        active_strategies = db.query(Strategy).filter(
            Strategy.status == StrategyStatus.active
        ).all()
        for strategy in active_strategies:
            evaluate_strategy.delay(strategy.id)
        return {"evaluated": len(active_strategies)}
    finally:
        db.close()
