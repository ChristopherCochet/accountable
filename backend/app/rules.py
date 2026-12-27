"""The business rules. `frontend/src/rules.ts` is the same list in TypeScript."""

from collections.abc import Iterable
from datetime import date

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
STAGE_NAMES = {stage: stage.capitalize() for stage in STAGES}
DEFAULT_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
CLOSED_STAGES = ("won", "lost")

STATUSES = ("lead", "qualified", "customer")
STATUS_NAMES = {status: status.capitalize() for status in STATUSES}

USER_KINDS = ("note", "call", "email")
SYSTEM_KINDS = ("stage_change", "status_change")
KINDS = USER_KINDS + SYSTEM_KINDS


def is_open(stage: str) -> bool:
    return stage not in CLOSED_STAGES


def is_late(stage: str, close_date: date, today: date) -> bool:
    return is_open(stage) and close_date < today


def expected_revenue(deals: Iterable[tuple[int, int]]) -> int:
    """Whole dollars from (value, probability) pairs. Rounds once, halves up."""
    return (sum(value * probability for value, probability in deals) + 50) // 100
