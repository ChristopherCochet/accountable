from sqlalchemy import select

from app.db import activities


def test_log_edit_and_delete(client, make):
    ada = make.contact()
    entry = make.activity(contact_id=ada["id"], kind="call", description="  Rang  ")
    assert (entry["description"], entry["about_name"]) == ("Rang", ada["name"])

    url = f"/api/activities/{entry['id']}"
    edited = client.patch(url, json={"kind": "email", "description": "Wrote"}).json()
    assert (edited["kind"], edited["description"]) == ("email", "Wrote")
    assert client.delete(url).status_code == 204
    assert client.delete(url).status_code == 404


def test_mark_done_and_not_done(client, make):
    entry = make.activity(deal_id=make.deal()["id"], follow_up_date="2026-12-20")
    url = f"/api/activities/{entry['id']}"
    assert client.patch(url, json={"follow_up_done": True}).json()["follow_up_done"] is True
    assert client.patch(url, json={"follow_up_done": False}).json()["follow_up_done"] is False
    client.patch(url, json={"follow_up_done": True})
    cleared = client.patch(url, json={"follow_up_date": None}).json()
    assert (cleared["follow_up_date"], cleared["follow_up_done"]) == (None, False)


def test_done_needs_a_follow_up_date(client, make):
    entry = make.activity(contact_id=make.contact()["id"])
    response = client.patch(f"/api/activities/{entry['id']}", json={"follow_up_done": True})
    assert response.status_code == 422


def test_system_entries_cannot_be_created_edited_or_deleted(client, make, query):
    ada = make.contact()
    body = {
        "kind": "status_change",
        "contact_id": ada["id"],
        "description": "x",
        "occurred_at": "2026-12-01T09:00",
    }
    assert client.post("/api/activities", json=body).status_code == 422

    client.patch(f"/api/contacts/{ada['id']}", json={"status": "customer"})
    [system] = query(select(activities))
    url = f"/api/activities/{system['id']}"
    assert client.patch(url, json={"description": "x"}).status_code == 422
    assert client.delete(url).status_code == 422
    assert len(query(select(activities))) == 1


def test_input_is_checked(client, make):
    ada, deal = make.contact(), make.deal()
    base = {
        "kind": "note",
        "contact_id": ada["id"],
        "description": "x",
        "occurred_at": "2026-12-01T09:00",
    }
    for bad in (
        {"description": "   "},
        {"description": "x" * 2001},
        {"deal_id": deal["id"]},  # both
        {"contact_id": None},  # neither
        {"contact_id": 999},
        {"occurred_at": None},
        {"follow_up_date": "soon"},
    ):
        assert client.post("/api/activities", json=base | bad).status_code == 422, bad
    assert client.patch("/api/activities/999", json={}).status_code == 404
