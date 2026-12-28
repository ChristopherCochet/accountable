from datetime import datetime
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import AfterValidator, BaseModel

from app.features.contacts.schemas import Contact
from app.features.deals.schemas import Deal
from app.schemas import Name, OptionalText, unchanged


def web_address(value: str | None) -> str | None:
    """Adds https:// if missing. Only http and https addresses are allowed."""
    if value is None:
        return None
    address = value if "://" in value else f"https://{value}"
    try:
        parts = urlsplit(address)
        parts.port  # noqa: B018  raises if the port is not a number
        host = parts.hostname or ""
        valid = (
            parts.scheme in ("http", "https")
            and "." in host
            and parts.username is None
            and not any(character.isspace() for character in address)
        )
    except ValueError:
        valid = False
    if not valid:
        raise ValueError("Enter a web address, such as example.com")
    return address


Website = Annotated[OptionalText, AfterValidator(web_address)]


class OrganizationCreate(BaseModel):
    name: Name
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class OrganizationUpdate(OrganizationCreate):
    # Left out means unchanged. Sending null is refused.
    name: Name = unchanged()


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    deal_count: int
    created_at: datetime
    updated_at: datetime


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]
