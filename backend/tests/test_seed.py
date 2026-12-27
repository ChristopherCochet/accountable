from datetime import date, datetime, timedelta

import pytest
from sqlalchemy import func, insert, select

from app.db import activities, contacts, deals, make_engine, organizations
from app.seed import reset, seed

DAYS = [
    date(2026, 1, 1),
    date(2026, 3, 1),
    date(2026, 6, 15),
    date(2026, 12, 31),
    date(2028, 2, 29),
]


def count(connection, table, *where):
    return connection.scalar(select(func.count()).select_from(table).where(*where))


@pytest.mark.parametrize("today", DAYS, ids=str)
def test_sample_data_has_the_right_shape(connection, today):
    seed(connection, datetime(today.year, today.month, today.day, 12))

    assert count(connection, organizations) == 10
    industries = connection.scalars(select(organizations.c.industry).distinct()).all()
    assert len(industries) >= 6
    assert count(connection, contacts) == 24
    for status in ("lead", "qualified", "customer"):
        assert count(connection, contacts, contacts.c.status == status) == 8
    with_contacts = select(func.count(contacts.c.organization_id.distinct()))
    assert connection.scalar(with_contacts) == 10

    assert count(connection, deals) == 42
    assert count(connection, deals, deals.c.stage == "won") == 20
    assert count(connection, deals, deals.c.stage == "lost") == 4
    assert len(connection.scalars(select(deals.c.stage).distinct()).all()) == 6
    open_stages = deals.c.stage.not_in(["won", "lost"])
    assert count(connection, deals, open_stages, deals.c.close_date < today) >= 3

    assert 55 <= count(connection, activities) <= 75
    pending = [activities.c.follow_up_done.is_(False), activities.c.follow_up_date.is_not(None)]
    assert count(connection, activities, *pending, activities.c.follow_up_date < today) >= 3
    soon = activities.c.follow_up_date.between(today, today + timedelta(days=14))
    assert count(connection, activities, *pending, soon) >= 6

    won = connection.scalars(select(deals.c.close_date).where(deals.c.stage == "won")).all()
    assert max(won) <= today
    months = {(day.year, day.month) for day in won}
    assert 10 <= len(months) <= 12  # no more than two months without a win
    assert min(won) > today - timedelta(days=366)

    # Columns are numbered 0, 1, 2 with no gaps.
    for stage in ("new", "won", "lost"):
        query = select(deals.c.position).where(deals.c.stage == stage).order_by(deals.c.position)
        positions = connection.scalars(query).all()
        assert positions == list(range(len(positions)))


def test_reset_wipes_earlier_changes(database):
    reset(database)
    engine = make_engine(database)
    with engine.begin() as connection:
        connection.execute(insert(organizations).values(name="Added by hand"))
    reset(database)
    with engine.connect() as connection:
        assert count(connection, organizations) == 10
        assert count(connection, organizations, organizations.c.name == "Added by hand") == 0
    engine.dispose()
