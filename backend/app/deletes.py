"""Counts what a delete would remove. It follows the cascades in `db.py`."""

from sqlalchemy import Connection, func, or_, select

from app.db import activities, contacts, deals
from app.schemas import DeleteImpact


def _count(connection: Connection, table, *where) -> int:
    return connection.execute(select(func.count()).select_from(table).where(*where)).scalar_one()


def organization_impact(connection: Connection, organization_id: int) -> DeleteImpact:
    its_contacts = select(contacts.c.id).where(contacts.c.organization_id == organization_id)
    its_deals = select(deals.c.id).where(deals.c.organization_id == organization_id)
    return DeleteImpact(
        contacts=_count(connection, contacts, contacts.c.organization_id == organization_id),
        deals=_count(connection, deals, deals.c.organization_id == organization_id),
        activities=_count(
            connection,
            activities,
            or_(activities.c.contact_id.in_(its_contacts), activities.c.deal_id.in_(its_deals)),
        ),
    )


def contact_impact(connection: Connection, contact_id: int) -> DeleteImpact:
    # Deals are kept: they only lose their main contact.
    where = activities.c.contact_id == contact_id
    return DeleteImpact(activities=_count(connection, activities, where))


def deal_impact(connection: Connection, deal_id: int) -> DeleteImpact:
    where = activities.c.deal_id == deal_id
    return DeleteImpact(activities=_count(connection, activities, where))
