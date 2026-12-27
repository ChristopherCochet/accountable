from sqlalchemy import select, update

from app import rules
from app.db import contacts, deals, organizations
from app.repository import Repository, Row


class DealRepository(Repository):
    table = deals

    def _query(self):
        return (
            select(
                deals,
                organizations.c.name.label("organization_name"),
                contacts.c.name.label("contact_name"),
            )
            .join(organizations, deals.c.organization_id == organizations.c.id)
            .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
        )

    def column(self, stage: str) -> list[Row]:
        """The deals of one stage, top of the column first."""
        query = self._query().where(deals.c.stage == stage)
        return self._all(query.order_by(deals.c.position, deals.c.id))

    def set_order(self, deal_ids: list[int]) -> None:
        """Number the given deals 0, 1, 2 in that order."""
        for position, deal_id in enumerate(deal_ids):
            self.connection.execute(
                update(deals)
                .where(deals.c.id == deal_id, deals.c.position != position)
                .values(position=position)
            )

    def tidy_columns(self) -> None:
        """Close any gaps in the numbering, for example after a delete."""
        for stage in rules.STAGES:
            self.set_order([deal["id"] for deal in self.column(stage)])

    def clear_contact(self, contact_id: int, keep_organization_id: int) -> None:
        """Remove a contact as main contact on deals of other organizations."""
        self.connection.execute(
            update(deals)
            .where(
                deals.c.contact_id == contact_id,
                deals.c.organization_id != keep_organization_id,
            )
            .values(contact_id=None)
        )
