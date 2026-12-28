"""The plain actions every table needs. Each area adds its own queries."""

from typing import Any

from sqlalchemy import Connection, Table, delete, insert, select, update

Row = dict[str, Any]


class Repository:
    table: Table

    def __init__(self, connection: Connection):
        self.connection = connection

    def _all(self, query) -> list[Row]:
        return [dict(row) for row in self.connection.execute(query).mappings()]

    def _query(self):
        """What a record looks like when read. Areas add joined names here."""
        return select(self.table)

    def list(self, *where) -> list[Row]:
        return self._all(self._query().where(*where).order_by(self.table.c.id))

    def get(self, record_id: int) -> Row | None:
        rows = self.list(self.table.c.id == record_id)
        return rows[0] if rows else None

    def insert(self, values: Row) -> int:
        query = insert(self.table).values(values).returning(self.table.c.id)
        return self.connection.execute(query).scalar_one()

    def update(self, record_id: int, values: Row) -> None:
        if values:
            query = update(self.table).where(self.table.c.id == record_id).values(values)
            self.connection.execute(query)

    def delete(self, record_id: int) -> None:
        self.connection.execute(delete(self.table).where(self.table.c.id == record_id))
