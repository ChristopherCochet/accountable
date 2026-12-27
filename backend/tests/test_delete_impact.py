from sqlalchemy import func, select

from app.db import activities, contacts, deals, make_engine


def totals(database):
    engine = make_engine(database)
    with engine.connect() as connection:
        result = {
            table.name: connection.scalar(select(func.count()).select_from(table))
            for table in (contacts, deals, activities)
        }
    engine.dispose()
    return {
        "contacts": result["contact"],
        "deals": result["deal"],
        "activities": result["activity"],
    }


def check(client, database, url):
    """The counts shown beforehand must match what really disappears."""
    impact = client.get(f"{url}/delete-impact").json()
    before = totals(database)
    assert client.delete(url).status_code == 204
    after = totals(database)
    removed = {key: before[key] - after[key] for key in before}
    own = url.split("/")[-2]  # the record itself is not part of "what else"
    if own in removed:
        removed[own] -= 1
    assert removed == impact
    return impact


def test_organization_with_nothing_linked(client, database, make):
    organization = make.organization()
    impact = check(client, database, f"/api/organizations/{organization['id']}")
    assert impact == {"contacts": 0, "deals": 0, "activities": 0}


def test_deleting_a_contact_counts_its_entries(client, database, make):
    ada = make.contact()
    client.patch(f"/api/contacts/{ada['id']}", json={"status": "customer"})
    impact = check(client, database, f"/api/contacts/{ada['id']}")
    assert impact == {"contacts": 0, "deals": 0, "activities": 1}


def test_deleting_an_organization_counts_contacts_and_their_entries(client, database, make):
    acme = make.organization()
    ada = make.contact(acme)
    make.contact(acme)
    make.contact()  # another organization's, which stays
    client.patch(f"/api/contacts/{ada['id']}", json={"status": "customer"})
    impact = check(client, database, f"/api/organizations/{acme['id']}")
    assert impact == {"contacts": 2, "deals": 0, "activities": 1}


def test_deleting_a_deal_counts_its_entries(client, database, make):
    deal = make.deal()
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "proposal"})
    impact = check(client, database, f"/api/deals/{deal['id']}")
    assert impact == {"contacts": 0, "deals": 0, "activities": 1}


def test_deleting_a_contact_leaves_the_deals(client, database, make):
    acme = make.organization()
    ada = make.contact(acme)
    make.deal(acme, contact_id=ada["id"])
    impact = check(client, database, f"/api/contacts/{ada['id']}")
    assert impact == {"contacts": 0, "deals": 0, "activities": 0}


def test_deleting_an_organization_counts_everything_under_it(client, database, make):
    acme = make.organization()
    ada = make.contact(acme)
    deal = make.deal(acme, contact_id=ada["id"])
    make.deal(acme)
    make.deal()
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"})
    client.patch(f"/api/contacts/{ada['id']}", json={"status": "customer"})
    impact = check(client, database, f"/api/organizations/{acme['id']}")
    assert impact == {"contacts": 1, "deals": 2, "activities": 2}
