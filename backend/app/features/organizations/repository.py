from sqlalchemy import func, select

from app.db import contacts, deals, organizations
from app.repository import Repository


class OrganizationRepository(Repository):
    table = organizations

    def _query(self):
        def count(child):
            return (
                select(func.count())
                .where(child.c.organization_id == organizations.c.id)
                .scalar_subquery()
            )

        return select(
            organizations,
            count(contacts).label("contact_count"),
            count(deals).label("deal_count"),
        )

    def find_by_name(self, name: str):
        rows = self.list(organizations.c.name == name)  # the column ignores case
        return rows[0] if rows else None
