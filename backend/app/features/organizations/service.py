from sqlalchemy import Connection

from app.db import contacts, deals
from app.deletes import organization_impact
from app.errors import Conflict, NotFound
from app.features.activities.repository import ActivityRepository
from app.features.contacts.repository import ContactRepository
from app.features.deals.repository import DealRepository
from app.features.organizations.repository import OrganizationRepository
from app.features.organizations.schemas import OrganizationCreate, OrganizationUpdate
from app.schemas import DeleteImpact


class OrganizationService:
    def __init__(self, connection: Connection):
        self.connection = connection
        self.organizations = OrganizationRepository(connection)

    def list(self):
        return self.organizations.list()

    def get(self, organization_id: int):
        organization = self.organizations.get(organization_id)
        if organization is None:
            raise NotFound("Organization not found")
        return organization

    def detail(self, organization_id: int):
        """The organization with its linked records."""
        linked = ContactRepository(self.connection).list(
            contacts.c.organization_id == organization_id
        )
        its_deals = DealRepository(self.connection).list(deals.c.organization_id == organization_id)
        return self.get(organization_id) | {"contacts": linked, "deals": its_deals}

    def create(self, data: OrganizationCreate):
        self._check_name_free(data.name)
        return self.get(self.organizations.insert(data.model_dump()))

    def update(self, organization_id: int, data: OrganizationUpdate):
        self.get(organization_id)
        changes = data.model_dump(exclude_unset=True)
        if "name" in changes:
            self._check_name_free(changes["name"], organization_id)
        self.organizations.update(organization_id, changes)
        return self.get(organization_id)

    def timeline(self, organization_id: int):
        self.get(organization_id)
        return ActivityRepository(self.connection).for_organization(organization_id)

    def delete_impact(self, organization_id: int) -> DeleteImpact:
        self.get(organization_id)
        return organization_impact(self.connection, organization_id)

    def delete(self, organization_id: int) -> None:
        self.get(organization_id)
        self.organizations.delete(organization_id)
        DealRepository(self.connection).tidy_columns()

    def _check_name_free(self, name: str, own_id: int | None = None) -> None:
        other = self.organizations.find_by_name(name)
        if other and other["id"] != own_id:
            raise Conflict("That name is already used", field="name")
