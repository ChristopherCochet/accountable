from sqlalchemy import select

from app.db import contacts, organizations
from app.repository import Repository


class ContactRepository(Repository):
    table = contacts

    def _query(self):
        return select(contacts, organizations.c.name.label("organization_name")).join(organizations)
