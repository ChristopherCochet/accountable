from sqlalchemy import select

from app.db import activities


def url(deal):
    return f"/api/deals/{deal['id']}"


def column(client, stage):
    deals = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    deals.sort(key=lambda d: d["position"])
    assert [d["position"] for d in deals] == list(range(len(deals)))
    return [d["name"] for d in deals]


def entries(query):
    return [row["description"] for row in query(select(activities))]


def test_add_list_edit_delete(client, make):
    acme = make.organization(name="Acme")
    ada = make.contact(acme, name="Ada")
    deal = make.deal(acme, name="Big one", contact_id=ada["id"], value=48000)
    assert (deal["stage"], deal["probability"]) == ("new", 10)
    assert (deal["organization_name"], deal["contact_name"]) == ("Acme", "Ada")
    assert [d["name"] for d in client.get("/api/deals").json()] == ["Big one"]

    assert client.patch(url(deal), json={"value": 500}).json()["value"] == 500
    assert client.patch(url(deal), json={"contact_id": None}).json()["contact_id"] is None
    assert client.delete(url(deal)).status_code == 204
    assert client.get(url(deal)).status_code == 404


def test_a_new_deal_goes_to_the_top_of_its_column(client, make):
    make.deal(name="first")
    make.deal(name="second")
    assert column(client, "new") == ["second", "first"]


def test_the_main_contact_must_belong_to_the_organization(client, make):
    acme = make.organization()
    stranger = make.contact()
    response = client.post(
        "/api/deals",
        json={
            "name": "x",
            "organization_id": acme["id"],
            "contact_id": stranger["id"],
            "value": 1,
            "close_date": "2027-01-01",
        },
    )
    assert response.status_code == 422
    assert "contact_id" in response.json()["errors"]

    deal = make.deal(acme, contact_id=make.contact(acme)["id"])
    assert client.patch(url(deal), json={"contact_id": stranger["id"]}).status_code == 422
    other = make.organization()
    assert client.patch(url(deal), json={"organization_id": other["id"]}).status_code == 422


def test_a_stage_change_sets_probability_logs_and_goes_to_the_top(client, make, query):
    make.deal(name="already there", stage="proposal")
    deal = make.deal(name="mover")
    moved = client.patch(url(deal), json={"stage": "proposal"}).json()
    assert (moved["probability"], moved["close_date"]) == (50, "2027-03-01")
    assert column(client, "proposal") == ["mover", "already there"]
    assert column(client, "new") == []
    assert entries(query) == ["Moved from New to Proposal"]


def test_a_typed_probability_is_kept_until_the_stage_changes(client, make):
    deal = make.deal(stage="proposal", probability=65)
    assert deal["probability"] == 65
    assert client.patch(url(deal), json={"name": "renamed"}).json()["probability"] == 65
    assert client.patch(url(deal), json={"probability": 70}).json()["probability"] == 70
    assert client.patch(url(deal), json={"stage": "negotiation"}).json()["probability"] == 75


def test_probability_is_fixed_on_won_and_lost(client, make):
    won = make.deal(stage="won")
    lost = make.deal(stage="lost")
    assert (won["probability"], lost["probability"]) == (100, 0)
    for deal in (won, lost):
        response = client.patch(url(deal), json={"probability": 40})
        assert response.status_code == 422
    open_deal = make.deal()
    response = client.patch(url(open_deal), json={"stage": "won", "probability": 40})
    assert response.status_code == 422


def test_closing_sets_today_and_reopening_keeps_it(client, make):
    deal = make.deal()
    for stage in ("won", "lost"):
        closed = client.patch(url(deal), json={"stage": stage}).json()
        assert closed["close_date"] == "2026-12-15"
    reopened = client.patch(url(deal), json={"stage": "qualified"}).json()
    assert (reopened["close_date"], reopened["probability"]) == ("2026-12-15", 25)


def test_a_new_close_date_given_with_the_closing_is_kept(client, make):
    deal = make.deal()
    closed = client.patch(url(deal), json={"stage": "won", "close_date": "2026-11-30"}).json()
    assert closed["close_date"] == "2026-11-30"


def test_deleting_a_contact_keeps_their_deals(client, make):
    acme = make.organization()
    ada = make.contact(acme)
    deal = make.deal(acme, contact_id=ada["id"])
    client.delete(f"/api/contacts/{ada['id']}")
    assert client.get(url(deal)).json()["contact_id"] is None


def test_moving_a_contact_clears_them_from_their_old_deals(client, make):
    acme, other = make.organization(), make.organization()
    ada = make.contact(acme)
    deal = make.deal(acme, contact_id=ada["id"])
    client.patch(f"/api/contacts/{ada['id']}", json={"organization_id": other["id"]})
    assert client.get(url(deal)).json()["contact_id"] is None


def test_linked_records_are_on_the_pages(client, make):
    acme = make.organization()
    ada = make.contact(acme)
    make.deal(acme, name="Linked", contact_id=ada["id"])
    for path in (f"/api/organizations/{acme['id']}", f"/api/contacts/{ada['id']}"):
        assert [d["name"] for d in client.get(path).json()["deals"]] == ["Linked"]


def test_deleting_leaves_no_gaps(client, make):
    make.deal(name="a")
    middle = make.deal(name="b")
    make.deal(name="c")
    client.delete(url(middle))
    assert column(client, "new") == ["c", "a"]


def test_text_and_numbers_are_checked(client, make):
    acme = make.organization()
    base = {"name": "x", "organization_id": acme["id"], "value": 1, "close_date": "2027-01-01"}
    assert client.post("/api/deals", json=base | {"name": "  x  "}).json()["name"] == "x"
    for bad, field in [
        ({"name": "   "}, "name"),
        ({"value": -1}, "value"),
        ({"value": 1.5}, "value"),
        ({"probability": 101}, "probability"),
        ({"stage": "maybe"}, "stage"),
        ({"close_date": "soon"}, "close_date"),
        ({"close_date": None}, "close_date"),
        ({"organization_id": 999}, "organization_id"),
    ]:
        response = client.post("/api/deals", json=base | bad)
        assert response.status_code == 422, bad
        assert list(response.json()["errors"]) == [field]


def test_not_found(client):
    assert client.get("/api/deals/99").status_code == 404
    assert client.patch("/api/deals/99", json={}).status_code == 404
    assert client.delete("/api/deals/99").status_code == 404
