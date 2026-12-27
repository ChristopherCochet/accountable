"""Settings that tests can replace: the database file and "today"."""

import os
from datetime import date, datetime
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent


def database_path() -> Path:
    override = os.environ.get("ACCOUNTABLE_DB")
    return Path(override) if override else BACKEND_DIR / "data" / "accountable.db"


def get_today() -> date:
    override = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(override) if override else date.today()


def get_now() -> datetime:
    return datetime.combine(get_today(), datetime.now().time()).replace(microsecond=0)
