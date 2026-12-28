from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.schemas import Name, unchanged

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Value = Annotated[int, Field(ge=0, le=1_000_000_000_000)]
Probability = Annotated[int, Field(ge=0, le=100)]


class DealCreate(BaseModel):
    name: Name
    organization_id: int
    contact_id: int | None = None
    stage: Stage = "new"
    value: Value
    probability: Probability | None = None  # left out: the stage's usual one
    close_date: date


class DealUpdate(BaseModel):
    # Left out means unchanged. Only contact_id can be cleared with null.
    name: Name = unchanged()
    organization_id: int = unchanged()
    contact_id: int | None = None
    stage: Stage = unchanged()
    value: Value = unchanged()
    probability: Probability = unchanged()
    close_date: date = unchanged()


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int
    organization_name: str
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value: int
    probability: int
    close_date: date
    position: int
    created_at: datetime
    updated_at: datetime


class DealMove(BaseModel):
    stage: Stage
    position: Annotated[int, Field(ge=0)]
