"""Field types shared by the areas."""

from typing import Annotated

from pydantic import BaseModel, BeforeValidator, StringConstraints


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
