from datetime import date, datetime
from itertools import count

import pytest
from fastapi.testclient import TestClient

from app.db import make_engine, migrate
from app.dependencies import get_now, get_today
from app.main import create_app

TODAY = date(2026, 12, 15)
NOW = datetime(2026, 12, 15, 12, 0)


@pytest.fixture
def database(tmp_path):
    """An empty database of the test's own."""
    path = tmp_path / "test.db"
    migrate(path)
    return path


@pytest.fixture
def connection(database):
    engine = make_engine(database)
    with engine.connect() as connection:
        yield connection
    engine.dispose()


@pytest.fixture
def client(database):
    """The API over an empty database, with a fixed "today"."""
    app = create_app(database)
    app.dependency_overrides[get_today] = lambda: TODAY
    app.dependency_overrides[get_now] = lambda: NOW
    with TestClient(app) as client:
        yield client


@pytest.fixture
def make(client):
    """Creates records through the API, with sensible values for what is left out."""
    names = count(1)
    return Make(client, names)


class Make:
    def __init__(self, client, names):
        self.client = client
        self.names = names

    def _post(self, path, values):
        response = self.client.post(f"/api/{path}", json=values)
        assert response.status_code == 201, response.text
        return response.json()

    def organization(self, **values):
        name = f"Organization {next(self.names)}"
        return self._post("organizations", {"name": name} | values)

    def activity(self, **values):
        base = {"kind": "note", "description": "Hello", "occurred_at": "2026-12-01T09:00"}
        return self._post("activities", base | values)

    def deal(self, organization=None, **values):
        organization = organization or self.organization()
        base = {
            "name": f"Deal {next(self.names)}",
            "organization_id": organization["id"],
            "value": 1000,
            "close_date": "2027-03-01",
        }
        return self._post("deals", base | values)

    def contact(self, organization=None, **values):
        organization = organization or self.organization()
        name = f"Contact {next(self.names)}"
        return self._post(
            "contacts", {"name": name, "organization_id": organization["id"]} | values
        )


@pytest.fixture
def query(database):
    """Reads rows straight from the database."""

    def run(statement):
        engine = make_engine(database)
        with engine.connect() as connection:
            rows = [dict(row) for row in connection.execute(statement).mappings()]
        engine.dispose()
        return rows

    return run
