from sqlalchemy import Connection

from app import rules
from app.errors import Invalid, NotFound
from app.features.activities.repository import ActivityRepository
from app.features.activities.schemas import ActivityCreate, ActivityUpdate
from app.features.contacts.repository import ContactRepository
from app.features.deals.repository import DealRepository


class ActivityService:
    def __init__(self, connection: Connection):
        self.connection = connection
        self.activities = ActivityRepository(connection)

    def create(self, data: ActivityCreate):
        self._check_record(data.contact_id, data.deal_id)
        self._check_done(data.follow_up_done, data.follow_up_date)
        return self.activities.get(self.activities.insert(data.model_dump()))

    def update(self, activity_id: int, data: ActivityUpdate):
        before = self._user_entry(activity_id)
        changes = data.model_dump(exclude_unset=True)
        if "follow_up_date" in changes and changes["follow_up_date"] is None:
            changes.setdefault("follow_up_done", False)
        after = before | changes
        self._check_done(after["follow_up_done"], after["follow_up_date"])
        self.activities.update(activity_id, changes)
        return self.activities.get(activity_id)

    def delete(self, activity_id: int) -> None:
        self._user_entry(activity_id)
        self.activities.delete(activity_id)

    def _check_record(self, contact_id: int | None, deal_id: int | None) -> None:
        """An entry is about exactly one contact or one deal, which must exist."""
        if contact_id is not None and deal_id is None:
            if ContactRepository(self.connection).get(contact_id) is None:
                raise Invalid("Choose a contact", field="contact_id")
        elif deal_id is not None and contact_id is None:
            if DealRepository(self.connection).get(deal_id) is None:
                raise Invalid("Choose a deal", field="deal_id")
        else:
            raise Invalid("Choose one contact or one deal")

    def _user_entry(self, activity_id: int):
        activity = self.activities.get(activity_id)
        if activity is None:
            raise NotFound("Activity not found")
        if activity["kind"] in rules.SYSTEM_KINDS:
            raise Invalid("Entries written by the app cannot be changed")
        return activity

    def _check_done(self, done: bool, follow_up_date) -> None:
        if done and follow_up_date is None:
            raise Invalid("Add a follow-up date first", field="follow_up_date")
