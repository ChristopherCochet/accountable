from datetime import date, datetime

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import CheckConstraint, insert, inspect, select
from sqlalchemy.exc import IntegrityError

from app.db import activities, contacts, deals, make_engine, metadata, migrate, organizations


@pytest.fixture
def records(connection):
    """One organization, contact and deal. Returns their ids."""

    def add(table, **values):
        return connection.execute(insert(table).values(**values)).inserted_primary_key[0]

    organization = add(organizations, name="Acme")
    contact = add(contacts, name="Ada", organization_id=organization, status="lead")
    deal = add(deals, **deal_values(organization))
    connection.commit()
    return {"organization": organization, "contact": contact, "deal": deal}


def deal_values(organization_id, **changes):
    values = {
        "name": "Deal",
        "organization_id": organization_id,
        "stage": "new",
        "value": 100,
        "probability": 10,
        "close_date": date(2027, 1, 1),
        "position": 0,
    }
    return values | changes


def activity_values(**changes):
    values = {"kind": "note", "description": "Hello", "occurred_at": datetime(2026, 12, 1, 9)}
    return values | changes


def test_an_activity_needs_exactly_one_record(connection, records):
    for ids in ({}, {"contact_id": records["contact"], "deal_id": records["deal"]}):
        with pytest.raises(IntegrityError):
            connection.execute(insert(activities).values(activity_values(**ids)))
        connection.rollback()


@pytest.mark.parametrize("bad", [{"stage": "maybe"}, {"probability": 101}, {"value": -1}])
def test_bad_deals_are_refused(connection, records, bad):
    with pytest.raises(IntegrityError):
        connection.execute(insert(deals).values(deal_values(records["organization"], **bad)))


def test_organization_names_ignore_case(connection, records):
    with pytest.raises(IntegrityError):
        connection.execute(insert(organizations).values(name="ACME"))


def test_data_survives_closing_and_reopening(database):
    engine = make_engine(database)
    with engine.begin() as connection:
        connection.execute(insert(organizations).values(name="Kept"))
    engine.dispose()

    migrate(database)  # what the next start does
    engine = make_engine(database)
    with engine.connect() as connection:
        assert connection.scalars(select(organizations.c.name)).all() == ["Kept"]
    engine.dispose()


def test_migrations_match_the_tables(connection):
    differences = compare_metadata(MigrationContext.configure(connection), metadata)
    assert differences == []

    # Alembic does not compare check constraints, so compare their names here.
    for name, table in metadata.tables.items():
        expected = {c.name for c in table.constraints if isinstance(c, CheckConstraint)}
        actual = {c["name"] for c in inspect(connection).get_check_constraints(name)}
        assert actual == {str(n) for n in expected}, name
