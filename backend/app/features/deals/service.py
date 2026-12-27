from datetime import datetime

from sqlalchemy import Connection

from app import rules
from app.deletes import deal_impact
from app.errors import Invalid, NotFound
from app.features.activities.repository import ActivityRepository
from app.features.contacts.repository import ContactRepository
from app.features.deals.repository import DealRepository
from app.features.deals.schemas import DealCreate, DealMove, DealUpdate
from app.features.organizations.repository import OrganizationRepository
from app.schemas import DeleteImpact


def probability_for(stage: str, typed: int | None, current: int | None = None) -> int:
    """A typed figure wins, except on Won and Lost where it is fixed."""
    default = rules.DEFAULT_PROBABILITY[stage]
    if not rules.is_open(stage):
        if typed is not None and typed != default:
            message = f"{rules.STAGE_NAMES[stage]} deals are always {default}%"
            raise Invalid(message, field="probability")
        return default
    if typed is not None:
        return typed
    return default if current is None else current


class DealService:
    def __init__(self, connection: Connection, now: datetime):
        self.connection = connection
        self.now = now
        self.deals = DealRepository(connection)

    def list(self):
        return self.deals.list()

    def get(self, deal_id: int):
        deal = self.deals.get(deal_id)
        if deal is None:
            raise NotFound("Deal not found")
        return deal

    def create(self, data: DealCreate):
        self._check_links(data.organization_id, data.contact_id)
        values = data.model_dump()
        values["probability"] = probability_for(data.stage, data.probability)
        others = [deal["id"] for deal in self.deals.column(data.stage)]
        deal_id = self.deals.insert(values | {"position": 0})
        self.deals.set_order([deal_id, *others])
        return self.get(deal_id)

    def update(self, deal_id: int, data: DealUpdate):
        before = self.get(deal_id)
        changes = data.model_dump(exclude_unset=True)
        after = before | changes
        if {"organization_id", "contact_id"} & changes.keys():
            self._check_links(after["organization_id"], after["contact_id"])

        stage = after["stage"]
        if stage == before["stage"]:
            if "probability" in changes:
                changes["probability"] = probability_for(stage, changes["probability"])
            self.deals.update(deal_id, changes)
        else:
            typed = changes.get("probability")
            changes["probability"] = probability_for(stage, typed)
            keeps_date = changes.get("close_date", before["close_date"]) == before["close_date"]
            if not rules.is_open(stage) and keeps_date:
                changes["close_date"] = self.now.date()
            self.deals.update(deal_id, changes)
            # A stage changed without dragging goes to the top of its column.
            others = [deal["id"] for deal in self.deals.column(stage) if deal["id"] != deal_id]
            self.deals.set_order([deal_id, *others])
            self.deals.tidy_columns()
            self._log_stage_change(deal_id, before["stage"], stage)
        return self.get(deal_id)

    def timeline(self, deal_id: int):
        self.get(deal_id)
        return ActivityRepository(self.connection).for_deal(deal_id)

    def move(self, deal_id: int, data: DealMove):
        """Put a card at a position in a column. Returns the deals of the changed columns."""
        old = self.get(deal_id)["stage"]
        stage = data.stage
        order = [deal["id"] for deal in self.deals.column(stage) if deal["id"] != deal_id]
        order.insert(data.position, deal_id)  # past the end means last

        if stage != old:
            changes = {"stage": stage, "probability": rules.DEFAULT_PROBABILITY[stage]}
            if not rules.is_open(stage):
                changes["close_date"] = self.now.date()
            self.deals.update(deal_id, changes)
        self.deals.set_order(order)
        if stage != old:
            self.deals.tidy_columns()
            self._log_stage_change(deal_id, old, stage)

        columns = [stage] if stage == old else [old, stage]
        return [deal for column in columns for deal in self.deals.column(column)]

    def delete_impact(self, deal_id: int) -> DeleteImpact:
        self.get(deal_id)
        return deal_impact(self.connection, deal_id)

    def delete(self, deal_id: int) -> None:
        self.get(deal_id)
        self.deals.delete(deal_id)
        self.deals.tidy_columns()

    def _log_stage_change(self, deal_id: int, old: str, new: str) -> None:
        text = f"Moved from {rules.STAGE_NAMES[old]} to {rules.STAGE_NAMES[new]}"
        ActivityRepository(self.connection).add_system(
            "stage_change", text, self.now, deal_id=deal_id
        )

    def _check_links(self, organization_id: int, contact_id: int | None) -> None:
        if OrganizationRepository(self.connection).get(organization_id) is None:
            raise Invalid("Choose an organization", field="organization_id")
        if contact_id is None:
            return
        contact = ContactRepository(self.connection).get(contact_id)
        if contact is None or contact["organization_id"] != organization_id:
            raise Invalid("Choose a contact from this organization", field="contact_id")
