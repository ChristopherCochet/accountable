from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, StringConstraints

from app.schemas import unchanged

UserKind = Literal["note", "call", "email"]
Kind = Literal["note", "call", "email", "stage_change", "status_change"]
Description = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
]


def local_time(value: datetime) -> datetime:
    """Times are stored as local time without a zone."""
    if value.tzinfo:
        value = value.astimezone().replace(tzinfo=None)
    return value


OccurredAt = Annotated[datetime, AfterValidator(local_time)]


class ActivityCreate(BaseModel):
    kind: UserKind
    contact_id: int | None = None
    deal_id: int | None = None
    description: Description
    occurred_at: OccurredAt
    follow_up_date: date | None = None
    follow_up_done: bool = False


class ActivityUpdate(BaseModel):
    # Left out means unchanged. Only follow_up_date can be cleared with null.
    kind: UserKind = unchanged()
    description: Description = unchanged()
    occurred_at: OccurredAt = unchanged()
    follow_up_date: date | None = None
    follow_up_done: bool = unchanged()


class Activity(BaseModel):
    id: int
    kind: Kind
    contact_id: int | None
    deal_id: int | None
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    follow_up_done: bool
    about_name: str
    organization_name: str
