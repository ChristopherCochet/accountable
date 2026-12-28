"""Field types shared by the areas."""

from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator, Field, StringConstraints


def unchanged() -> Any:
    """The default of a field in an update: it may be left out, but sending null is refused.

    Pydantic does not validate defaults, and services read only the fields that were sent.
    """
    return Field(default=None)


def _blank_to_none(value):
    if isinstance(value, str):
        return value.strip() or None
    return value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]


class DeleteImpact(BaseModel):
    """What else goes when a record is deleted."""

    contacts: int = 0
    deals: int = 0
    activities: int = 0
