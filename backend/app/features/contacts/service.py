from datetime import datetime

from sqlalchemy import Connection

from app import rules
from app.db import contacts, deals
from app.deletes import contact_impact
from app.errors import Invalid, NotFound
from app.features.activities.repository import ActivityRepository
from app.features.contacts.repository import ContactRepository
from app.features.contacts.schemas import ContactCreate, ContactUpdate
from app.features.deals.repository import DealRepository
from app.features.organizations.repository import OrganizationRepository
from app.schemas import DeleteImpact


class ContactService:
    def __init__(self, connection: Connection, now: datetime):
        self.connection = connection
        self.now = now
        self.contacts = ContactRepository(connection)

    def list(self, status: str | None = None):
        where = [contacts.c.status == status] if status else []
        return self.contacts.list(*where)

    def get(self, contact_id: int):
        contact = self.contacts.get(contact_id)
        if contact is None:
            raise NotFound("Contact not found")
        return contact

    def detail(self, contact_id: int):
        """The contact with the deals where they are the main contact."""
        linked = DealRepository(self.connection).list(deals.c.contact_id == contact_id)
        return self.get(contact_id) | {"deals": linked}

    def create(self, data: ContactCreate):
        self._check_organization(data.organization_id)
        return self.get(self.contacts.insert(data.model_dump()))

    def update(self, contact_id: int, data: ContactUpdate):
        before = self.get(contact_id)
        changes = data.model_dump(exclude_unset=True)
        if "organization_id" in changes:
            self._check_organization(changes["organization_id"])
        self.contacts.update(contact_id, changes)

        status = changes.get("status", before["status"])
        if status != before["status"]:
            old, new = rules.STATUS_NAMES[before["status"]], rules.STATUS_NAMES[status]
            ActivityRepository(self.connection).add_system(
                "status_change",
                f"Status changed from {old} to {new}",
                self.now,
                contact_id=contact_id,
            )
        organization_id = changes.get("organization_id", before["organization_id"])
        if organization_id != before["organization_id"]:
            DealRepository(self.connection).clear_contact(contact_id, organization_id)
        return self.get(contact_id)

    def timeline(self, contact_id: int):
        self.get(contact_id)
        return ActivityRepository(self.connection).for_contact(contact_id)

    def delete_impact(self, contact_id: int) -> DeleteImpact:
        self.get(contact_id)
        return contact_impact(self.connection, contact_id)

    def delete(self, contact_id: int) -> None:
        self.get(contact_id)
        self.contacts.delete(contact_id)

    def _check_organization(self, organization_id: int) -> None:
        if OrganizationRepository(self.connection).get(organization_id) is None:
            raise Invalid("Choose an organization", field="organization_id")
