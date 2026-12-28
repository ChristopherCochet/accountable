def test_add_list_edit_delete(client, make):
    created = make.organization(name="Acme", website="acme.example.com", industry="Retail")
    assert created["website"] == "https://acme.example.com"
    assert created["contact_count"] == 0

    assert [o["name"] for o in client.get("/api/organizations").json()] == ["Acme"]

    url = f"/api/organizations/{created['id']}"
    edited = client.patch(url, json={"industry": "Wholesale"}).json()
    assert (edited["name"], edited["industry"]) == ("Acme", "Wholesale")

    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404


def test_a_duplicate_name_is_refused_whatever_the_case(client, make):
    make.organization(name="Acme")
    other = make.organization(name="Other")
    for response in (
        client.post("/api/organizations", json={"name": "ACME"}),
        client.patch(f"/api/organizations/{other['id']}", json={"name": "acme"}),
    ):
        assert response.status_code == 409
        assert response.json()["errors"] == {"name": "That name is already used"}


def test_a_duplicate_accented_name_is_refused_whatever_the_case(client, make):
    make.organization(name="Émile Works")
    other = make.organization(name="Other")
    for response in (
        client.post("/api/organizations", json={"name": "émile works"}),
        client.patch(f"/api/organizations/{other['id']}", json={"name": "ÉMILE WORKS"}),
    ):
        assert response.status_code == 409
        assert response.json()["errors"] == {"name": "That name is already used"}


def test_a_record_can_change_the_case_of_its_own_name(client, make):
    acme = make.organization(name="Acme")
    response = client.patch(f"/api/organizations/{acme['id']}", json={"name": "ACME"})
    assert response.status_code == 200


def test_spaces_are_trimmed_and_blank_optional_fields_are_empty(make):
    created = make.organization(name="  Acme  ", industry="   ", notes=" Hello ")
    assert (created["name"], created["industry"], created["notes"]) == ("Acme", None, "Hello")


def test_a_name_is_required_and_limited(client):
    for name, message in [
        ("   ", "Enter a name"),
        (None, "Enter a name"),
        ("x" * 121, "Use at most 120 characters"),
    ]:
        response = client.post("/api/organizations", json={"name": name})
        assert response.status_code == 422
        assert response.json()["errors"] == {"name": message}
    assert client.post("/api/organizations", json={"name": "x" * 120}).status_code == 201


def test_website_rules(client, make):
    assert make.organization(website="http://a.example.com/x")["website"].startswith("http://")
    for bad in ("javascript:alert(1)", "ftp://a.example.com", "not a site", "nodot"):
        response = client.post("/api/organizations", json={"name": bad, "website": bad})
        assert response.status_code == 422, bad


def test_name_cannot_be_cleared_by_editing(client, make):
    acme = make.organization()
    response = client.patch(f"/api/organizations/{acme['id']}", json={"name": None})
    assert response.status_code == 422


def test_not_found(client):
    assert client.get("/api/organizations/99").status_code == 404
    assert client.patch("/api/organizations/99", json={}).status_code == 404
    assert client.delete("/api/organizations/99").status_code == 404
    assert client.get("/api/organizations/99/delete-impact").status_code == 404
