"""The four tables, and how to connect to the database."""

from datetime import datetime
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
    event,
    inspect,
)

from app import rules
from app.config import BACKEND_DIR

metadata = MetaData(
    naming_convention={
        "pk": "pk_%(table_name)s",
        "uq": "uq_%(table_name)s_%(column_0_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "ix": "ix_%(table_name)s_%(column_0_name)s",
    }
)


def _timestamps() -> tuple[Column, Column]:
    return (
        Column("created_at", DateTime, nullable=False, default=datetime.now),
        Column("updated_at", DateTime, nullable=False, default=datetime.now, onupdate=datetime.now),
    )


def _one_of(column: str, values: tuple[str, ...]) -> CheckConstraint:
    quoted = ", ".join(f"'{value}'" for value in values)
    return CheckConstraint(f"{column} IN ({quoted})", name=f"{column}_known")


organizations = Table(
    "organization",
    metadata,
    Column("id", Integer, primary_key=True),
    # NOCASE makes the unique rule ignore upper and lower case.
    Column("name", String(120, collation="NOCASE"), nullable=False, unique=True),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    *_timestamps(),
)

contacts = Table(
    "contact",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(120), nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column(
        "organization_id",
        ForeignKey("organization.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    ),
    Column("status", String, nullable=False),
    *_timestamps(),
    _one_of("status", rules.STATUSES),
)

deals = Table(
    "deal",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(120), nullable=False),
    Column(
        "organization_id",
        ForeignKey("organization.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    ),
    Column("contact_id", ForeignKey("contact.id", ondelete="SET NULL"), index=True),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Integer, nullable=False),
    *_timestamps(),
    _one_of("stage", rules.STAGES),
    CheckConstraint("value >= 0", name="value_not_negative"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="probability_range"),
    Index("ix_deal_stage_position", "stage", "position"),
)

activities = Table(
    "activity",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("kind", String, nullable=False),
    Column("contact_id", ForeignKey("contact.id", ondelete="CASCADE"), index=True),
    Column("deal_id", ForeignKey("deal.id", ondelete="CASCADE"), index=True),
    Column("description", String(2000), nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date, index=True),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    *_timestamps(),
    _one_of("kind", rules.KINDS),
    CheckConstraint("(contact_id IS NULL) != (deal_id IS NULL)", name="one_record"),
)


def make_engine(path: Path, foreign_keys: bool = True) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})

    # Let SQLAlchemy, not the sqlite3 driver, decide where transactions start.
    @event.listens_for(engine, "connect")
    def on_connect(connection, _record):
        connection.isolation_level = None
        connection.execute(f"PRAGMA foreign_keys = {'ON' if foreign_keys else 'OFF'}")

    @event.listens_for(engine, "begin")
    def on_begin(connection):
        # Writers take the lock up front, so two changes queue instead of failing.
        immediate = connection.get_execution_options().get("immediate", False)
        connection.exec_driver_sql("BEGIN IMMEDIATE" if immediate else "BEGIN")

    return engine


def is_new(engine: Engine) -> bool:
    return not inspect(engine).has_table("organization")


def migrate(path: Path, on_new=None) -> None:
    """Bring the database up to date. `on_new(connection)` fills a brand new one.

    Foreign keys are off here, because rebuilding a SQLite table would otherwise
    delete the rows that point at it.
    """
    engine = make_engine(path, foreign_keys=False)
    try:
        new = is_new(engine)
        config = Config()
        config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
        with engine.begin() as connection:
            config.attributes["connection"] = connection
            command.upgrade(config, "head")
            if new and on_new:
                on_new(connection)
    finally:
        engine.dispose()
