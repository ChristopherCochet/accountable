from datetime import datetime
from typing import Annotated, Literal

from email_validator import EmailNotValidError, validate_email
from pydantic import AfterValidator, BaseModel

from app.features.deals.schemas import Deal
from app.schemas import Name, OptionalText, unchanged

Status = Literal["lead", "qualified", "customer"]


def email_address(value: str | None) -> str | None:
    if value is None:
        return None
    try:
        validate_email(value, check_deliverability=False)
    except EmailNotValidError:
        raise ValueError("Enter a valid email address") from None
    return value


Email = Annotated[OptionalText, AfterValidator(email_address)]


class ContactCreate(BaseModel):
    name: Name
    organization_id: int
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    status: Status = "lead"


class ContactUpdate(ContactCreate):
    # Left out means unchanged. Sending null is refused.
    name: Name = unchanged()
    organization_id: int = unchanged()
    status: Status = unchanged()


class Contact(BaseModel):
    id: int
    name: str
    organization_id: int
    organization_name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: Status
    created_at: datetime
    updated_at: datetime


class ContactDetail(Contact):
    deals: list[Deal]
