from sqlalchemy import select

from app.db import activities


def entries(query):
    return [row["description"] for row in query(select(activities))]


def test_add_list_edit_delete(client, make):
    acme = make.organization(name="Acme")
    ada = make.contact(acme, name="Ada", email="ada@example.com", job_title="Buyer")
    assert (ada["organization_name"], ada["status"]) == ("Acme", "lead")
    assert [c["name"] for c in client.get("/api/contacts").json()] == ["Ada"]

    url = f"/api/contacts/{ada['id']}"
    assert client.patch(url, json={"phone": "555"}).json()["phone"] == "555"
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404


def test_the_organization_page_lists_its_contacts(client, make):
    acme = make.organization()
    make.contact(acme, name="Ada")
    make.contact(name="Someone else")
    detail = client.get(f"/api/organizations/{acme['id']}").json()
    assert [c["name"] for c in detail["contacts"]] == ["Ada"]
    assert detail["contact_count"] == 1


def test_filter_by_status(client, make):
    make.contact(name="L", status="lead")
    make.contact(name="C", status="customer")
    found = client.get("/api/contacts", params={"status": "customer"}).json()
    assert [c["name"] for c in found] == ["C"]
    assert client.get("/api/contacts", params={"status": "nope"}).status_code == 422


def test_a_status_change_writes_one_entry(client, make, query):
    ada = make.contact()
    url = f"/api/contacts/{ada['id']}"
    client.patch(url, json={"status": "qualified"})
    assert entries(query) == ["Status changed from Lead to Qualified"]
    client.patch(url, json={"status": "qualified", "name": "Ada"})
    client.patch(url, json={"phone": "1"})
    assert len(entries(query)) == 1


def test_text_is_trimmed_and_checked(client, make):
    acme = make.organization()
    ada = make.contact(acme, name="  Ada  ", email="  ", phone=" 1 ")
    assert (ada["name"], ada["email"], ada["phone"]) == ("Ada", None, "1")

    for body, errors in [
        ({"name": "  "}, {"name": "Enter a name"}),
        ({"email": "not-an-email"}, {"email": "Enter a valid email address"}),
        ({"organization_id": 999}, {"organization_id": "Choose an organization"}),
        ({"organization_id": None}, {"organization_id": "Choose an organization"}),
        ({"status": "vip"}, {"status": "Check the status"}),
    ]:
        base = {"name": "Ada", "organization_id": acme["id"]}
        response = client.post("/api/contacts", json=base | body)
        assert (response.status_code, response.json()["errors"]) == (422, errors)


def test_not_found(client):
    assert client.get("/api/contacts/99").status_code == 404
    assert client.patch("/api/contacts/99", json={}).status_code == 404
    assert client.delete("/api/contacts/99").status_code == 404
