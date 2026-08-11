import os
from datetime import datetime, timedelta, timezone

from sqlmodel import Field, Session, SQLModel, create_engine

DATABASE_URL = os.environ["DATABASE_URL"]

# Render's Postgres URLs use the "postgres://" scheme; psycopg needs
# "postgresql://" (or "postgresql+psycopg://" -- either works with psycopg 3).
_engine_url = DATABASE_URL
if _engine_url.startswith("postgres://"):
    _engine_url = "postgresql://" + _engine_url[len("postgres://"):]

engine = create_engine(_engine_url, pool_pre_ping=True)


def now_utc() -> datetime:
    # Naive UTC (no tzinfo) on purpose -- SQLModel's plain `datetime` column
    # stores naive timestamps on both SQLite and Postgres, and comparing a
    # tz-aware value against one read back from the DB raises TypeError.
    # Every datetime this module produces or stores is UTC, just without
    # the tzinfo attached, so comparisons stay consistent end to end.
    return datetime.now(timezone.utc).replace(tzinfo=None)


def next_period_reset(from_time: datetime) -> datetime:
    # Simple 30-day rolling window rather than calendar-month arithmetic --
    # avoids the "what's a month" edge cases (Feb 30th etc.) for a feature
    # where the exact reset day isn't load-bearing.
    return from_time + timedelta(days=30)


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    firebase_uid: str = Field(index=True, unique=True)
    email: str
    display_name: str | None = None
    created_at: datetime = Field(default_factory=now_utc)

    stripe_customer_id: str | None = None
    subscription_status: str = Field(default="free")  # free | active | canceled | past_due
    subscription_period_end: datetime | None = None

    grades_used_this_period: int = Field(default=0)
    period_reset_at: datetime = Field(default_factory=lambda: next_period_reset(now_utc()))


def init_db() -> None:
    SQLModel.metadata.create_all(engine)


def get_session() -> Session:
    return Session(engine)
