from alembic import context

from app.config import database_path
from app.db import make_engine, metadata


def run(connection) -> None:
    # Batch mode rebuilds SQLite tables for changes it cannot make in place.
    context.configure(connection=connection, target_metadata=metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


connection = context.config.attributes.get("connection")
if connection is not None:
    run(connection)
else:  # The `alembic` command line, used to write new migrations.
    with make_engine(database_path(), foreign_keys=False).connect() as new_connection:
        run(new_connection)
