"""Made-up sample data, dated relative to today. `npm run seed` wipes and refills."""

import random
from collections.abc import Iterator
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert

from app import rules
from app.config import database_path, get_now
from app.db import activities, contacts, deals, make_engine, migrate, organizations

# Each organization's contacts, as (id, status).
People = dict[int, list[tuple[int, str]]]

ORGANIZATIONS = [
    ("Harborline Freight", "harborline", "Logistics"),
    ("Kestrelway Dental", "kestrelway", "Healthcare"),
    ("Copperleaf Print", "copperleaf", "Printing"),
    ("Tidewell Energy", "tidewell", "Energy"),
    ("Oakfold Joinery", "oakfold", "Manufacturing"),
    ("Solwick Robotics", "solwick", "Manufacturing"),
    ("Bramwick Foods", "bramwick", "Food and drink"),
    ("Marlowe & Finch", "marlowefinch", "Legal"),
    ("Pinecove Hotels", "pinecove", "Hospitality"),
    ("Northfold Schools", "northfold", "Education"),
]

PEOPLE = [
    "Priya Lindqvist", "Tomas Adeyrin", "Ines Calloway", "Marek Ostrowe", "Hana Vellacott",
    "Owen Brannigar", "Leila Morvane", "Dario Quenby", "Freya Stollard", "Kofi Ambersett",
    "Nadia Ferrowin", "Rowan Castellby", "Mei Tarrowly", "Jonas Hebblethorn", "Amara Vosloe",
    "Callum Draycott", "Sofia Menlove", "Ravi Thorncroft", "Elin Marchbank", "Bastien Roualt",
    "Yara Penhallow", "Lucas Wetherden", "Zainab Orrell", "Felix Ambrook",
]  # fmt: skip
JOB_TITLES = ["Operations manager", "Finance lead", "Office manager", "Director", "Buyer"]

OPEN_DEALS = {
    "new": ["Warehouse scanners", "Patient booking system", "Catalog reprint",
            "Solar monitoring", "Staff training days"],
    "qualified": ["Robot arm servicing", "Cold storage upgrade", "Case file archive",
                  "Lobby refurbishment", "Classroom tablets"],
    "proposal": ["Fleet tracking", "Turbine inspection", "Label printing",
                 "Room booking screens", "Workshop extraction"],
    "negotiation": ["Assembly line sensors", "Contract review tool", "Reception displays"],
}  # fmt: skip
WON_DEALS = [
    "Imaging equipment", "Packing line audit", "Route planning", "Site survey",
    "Timber stock system", "Test bench", "Guest wifi", "Library desks", "Loading bay doors",
    "Sterilizer service", "Poster campaign", "Meter upgrade", "Dust filters",
    "Vision inspection", "Allergen labelling", "Document scanning", "Laundry contract",
    "Science lab refit", "Driver handhelds", "Chair refurbishment",
]  # fmt: skip
LOST_DEALS = ["Brochure run", "Archive move", "School minibus", "Spa fit-out"]

# Won deals in each of the last 12 months, this month first. 20 in all.
WINS_BY_MONTH = [2, 2, 1, 3, 0, 2, 1, 3, 2, 0, 2, 2]

LATE_DEALS = {"Case file archive", "Label printing", "Contract review tool"}

NOTES = [
    ("call", "Talked through delivery dates"),
    ("email", "Sent the outline quote"),
    ("note", "Budget meeting is next month"),
    ("call", "Walked through the demo"),
    ("email", "Shared two customer references"),
    ("note", "Prefers to be contacted in the morning"),
    ("call", "Agreed the scope for the first phase"),
    ("email", "Sent the revised price list"),
]
FOLLOW_UPS = [
    "Send revised contract terms", "Chase sign-off on samples", "Call back about the budget",
    "Confirm delivery dates", "Email the quote", "Check the sizes", "Book a site visit",
    "Ask about spring plans", "Share photos of past work", "Confirm who signs",
]  # fmt: skip
# Days from today. Negative is overdue.
FOLLOW_UP_DAYS = [-6, -4, -2, 1, 2, 4, 6, 9, 11, 13]


def _month_start(today: date, months_back: int) -> date:
    index = today.year * 12 + today.month - 1 - months_back
    return date(index // 12, index % 12 + 1, 1)


def _day_in_month(today: date, months_back: int, pick: random.Random) -> date:
    start = _month_start(today, months_back)
    last_day = today.day if months_back == 0 else 28
    return start.replace(day=pick.randint(1, last_day))


def _value(pick: random.Random) -> int:
    return pick.choice([pick.randint(4, 60), pick.randint(4, 60), pick.randint(61, 300)]) * 500


def _insert(connection: Connection, table, **values) -> int:
    return connection.execute(insert(table).values(**values).returning(table.c.id)).scalar_one()


def _past(today: date, pick: random.Random) -> datetime:
    """A working-hours moment in the last 90 days."""
    day = today - timedelta(days=pick.randint(1, 90))
    return datetime.combine(day, time(pick.randint(8, 17), pick.randint(0, 59)))


def _add_activity(
    connection: Connection, kind: str, description: str, occurred_at: datetime, **values
) -> None:
    _insert(
        connection,
        activities,
        kind=kind,
        description=description,
        occurred_at=occurred_at,
        **values,
    )


def _add_organizations(connection: Connection) -> list[int]:
    return [
        _insert(
            connection,
            organizations,
            name=name,
            website=f"https://{domain}.example.com",
            industry=industry,
        )
        for name, domain, industry in ORGANIZATIONS
    ]


def _add_contacts(
    connection: Connection, organization_ids: list[int], pick: random.Random
) -> People:
    people: People = {}
    for index, person in enumerate(PEOPLE):
        place = index % len(organization_ids)
        status = rules.STATUSES[index % 3]
        first, last = person.lower().split()
        contact_id = _insert(
            connection,
            contacts,
            name=person,
            email=f"{first}.{last}@{ORGANIZATIONS[place][1]}.example.com",
            phone=f"+1 555 01{index:02d}",
            job_title=pick.choice(JOB_TITLES),
            organization_id=organization_ids[place],
            status=status,
        )
        people.setdefault(organization_ids[place], []).append((contact_id, status))
    return people


def _planned_deals(today: date, pick: random.Random) -> Iterator[tuple[str, str, date]]:
    """The name, stage and close date of each deal, in the order they are added."""
    for stage, names in OPEN_DEALS.items():
        for name in names:
            if name in LATE_DEALS:
                yield name, stage, today - timedelta(days=pick.randint(2, 20))
            else:
                yield name, stage, today + timedelta(days=pick.randint(5, 90))

    won_names = iter(WON_DEALS)
    for months_back, wins in enumerate(WINS_BY_MONTH):
        dates = sorted((_day_in_month(today, months_back, pick) for _ in range(wins)), reverse=True)
        for close_date in dates:
            yield next(won_names), "won", close_date

    for index, name in enumerate(LOST_DEALS):
        yield name, "lost", today - timedelta(days=20 + index * 55)


def _add_deals(
    connection: Connection,
    organization_ids: list[int],
    people: People,
    today: date,
    pick: random.Random,
) -> list[tuple[int, str]]:
    positions = dict.fromkeys(rules.STAGES, 0)
    deal_ids: list[tuple[int, str]] = []
    for name, stage, close_date in _planned_deals(today, pick):
        organization_id = organization_ids[len(deal_ids) % len(organization_ids)]
        deal_id = _insert(
            connection,
            deals,
            name=name,
            organization_id=organization_id,
            contact_id=pick.choice(people[organization_id])[0],
            stage=stage,
            value=_value(pick),
            probability=rules.DEFAULT_PROBABILITY[stage],
            close_date=close_date,
            position=positions[stage],
        )
        positions[stage] += 1
        deal_ids.append((deal_id, stage))
    return deal_ids


def _add_activities(
    connection: Connection,
    all_contacts: list[tuple[int, str]],
    deal_ids: list[tuple[int, str]],
    now: datetime,
    pick: random.Random,
) -> None:
    """Notes, calls, emails and follow-ups that people logged."""
    today = now.date()

    def past() -> datetime:
        return _past(today, pick)

    def add_activity(kind: str, description: str, occurred_at: datetime, **values) -> None:
        _add_activity(connection, kind, description, occurred_at, **values)

    def subject(index: int) -> dict[str, int]:
        if index % 3 == 0:
            return {"contact_id": all_contacts[index % len(all_contacts)][0]}
        return {"deal_id": deal_ids[index % 18][0]}  # the open deals

    for index in range(36):
        kind, description = NOTES[index % len(NOTES)]
        add_activity(kind, description, past(), **subject(index))

    # A few very recent ones, so "recent activity" looks alive.
    for hours, index in ((1, 1), (3, 5), (26, 9), (50, 14)):
        kind, description = NOTES[index % len(NOTES)]
        add_activity(kind, description, now - timedelta(hours=hours), **subject(index))

    for index, (days, description) in enumerate(zip(FOLLOW_UP_DAYS, FOLLOW_UPS, strict=True)):
        add_activity(
            pick.choice(rules.USER_KINDS),
            description,
            past(),
            follow_up_date=today + timedelta(days=days),
            **subject(index + 2),
        )

    for index in range(4):
        add_activity(
            "call",
            "Followed up as agreed",
            past(),
            follow_up_date=today - timedelta(days=10 + index * 7),
            follow_up_done=True,
            **subject(index + 7),
        )


def _add_system_entries(
    connection: Connection,
    all_contacts: list[tuple[int, str]],
    deal_ids: list[tuple[int, str]],
    today: date,
    pick: random.Random,
) -> None:
    """The entries the app writes itself, matching where each record is now."""
    # Stage moves for some deals, matching where each one is now.
    moved = [deal for deal in deal_ids if deal[1] in ("qualified", "proposal", "negotiation")][:8]
    moved += [deal for deal in deal_ids if deal[1] == "won"][:3]
    for deal_id, stage in moved:
        previous = rules.STAGES[min(rules.STAGES.index(stage), 4) - 1]
        text = f"Moved from {rules.STAGE_NAMES[previous]} to {rules.STAGE_NAMES[stage]}"
        _add_activity(connection, "stage_change", text, _past(today, pick), deal_id=deal_id)

    qualified = [contact for contact in all_contacts if contact[1] == "qualified"][:3]
    for contact_id, _status in qualified:
        text = "Status changed from Lead to Qualified"
        _add_activity(connection, "status_change", text, _past(today, pick), contact_id=contact_id)


def seed(connection: Connection, now: datetime | None = None) -> None:
    """Replace everything with the sample data, inside the caller's transaction."""
    now = now or get_now()
    today = now.date()
    pick = random.Random(7)  # the same data every time, apart from the dates

    for table in (activities, deals, contacts, organizations):
        connection.execute(delete(table))

    organization_ids = _add_organizations(connection)
    people = _add_contacts(connection, organization_ids, pick)
    deal_ids = _add_deals(connection, organization_ids, people, today, pick)
    all_contacts = [contact for group in people.values() for contact in group]
    _add_activities(connection, all_contacts, deal_ids, now, pick)
    _add_system_entries(connection, all_contacts, deal_ids, today, pick)


def reset(path) -> None:
    """Empty and refill in one transaction. The file stays, so this works while running."""
    migrate(path)
    engine = make_engine(path)
    try:
        with engine.execution_options(immediate=True).begin() as connection:
            seed(connection)
    finally:
        engine.dispose()


if __name__ == "__main__":
    reset(database_path())
    print(f"Sample data restored in {database_path()}")
