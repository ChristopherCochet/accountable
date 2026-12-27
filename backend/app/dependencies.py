"""What each request is handed. Tests can replace "today" and "now"."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection

from app.config import get_now, get_today


def get_connection(request: Request) -> Iterator[Connection]:
    """One transaction per request: every change is saved in full or not at all."""
    engine = request.app.state.engine
    if request.method != "GET":
        engine = engine.execution_options(immediate=True)
    with engine.begin() as connection:
        yield connection


# scope="function" commits before the answer is sent, so a reload sees the change.
Db = Annotated[Connection, Depends(get_connection, scope="function")]

__all__ = ["Db", "get_connection", "get_now", "get_today"]
