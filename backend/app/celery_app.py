from celery import Celery
from app.config import settings

celery_app = Celery(
    "algo_trading",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.tasks.strategy_executor"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Kolkata",
    enable_utc=True,
    task_track_started=True,
    beat_schedule={
        "evaluate-active-strategies": {
            "task": "app.tasks.strategy_executor.evaluate_all_strategies",
            "schedule": 60.0,  # every 60 seconds
        },
    },
)
