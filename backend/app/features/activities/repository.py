from datetime import datetime

from sqlalchemy import func, or_, select

from app.db import activities, contacts, deals, organizations
from app.repository import Repository, Row


class ActivityRepository(Repository):
    table = activities

    def _query(self):
        """Each entry with the name of the contact or deal it is about."""
        organization_id = func.coalesce(contacts.c.organization_id, deals.c.organization_id)
        return (
            select(
                activities,
                func.coalesce(contacts.c.name, deals.c.name).label("about_name"),
                organizations.c.name.label("organization_name"),
            )
            .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
            .outerjoin(deals, activities.c.deal_id == deals.c.id)
            .join(organizations, organizations.c.id == organization_id)
        )

    def add_system(self, kind: str, description: str, now: datetime, **record: int) -> None:
        """An entry the app writes itself. Pass contact_id or deal_id."""
        self.insert({"kind": kind, "description": description, "occurred_at": now, **record})

    def _newest(self, *where, limit: int | None = None) -> list[Row]:
        query = self._query().where(*where)
        query = query.order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
        return self._all(query.limit(limit))

    def for_organization(self, organization_id: int) -> list[Row]:
        return self._newest(organizations.c.id == organization_id)

    def for_contact(self, contact_id: int) -> list[Row]:
        """The contact's own entries, and those on deals where they are the main contact."""
        return self._newest(
            or_(activities.c.contact_id == contact_id, deals.c.contact_id == contact_id)
        )

    def for_deal(self, deal_id: int) -> list[Row]:
        return self._newest(activities.c.deal_id == deal_id)

    def recent(self, limit: int) -> list[Row]:
        return self._newest(limit=limit)

    def open_follow_ups(self) -> list[Row]:
        query = self._query().where(
            activities.c.follow_up_date.is_not(None), activities.c.follow_up_done.is_(False)
        )
        return self._all(query.order_by(activities.c.follow_up_date, activities.c.id))
