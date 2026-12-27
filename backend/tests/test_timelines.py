def texts(client, path):
    response = client.get(f"/api/{path}/timeline")
    assert response.status_code == 200
    return [entry["description"] for entry in response.json()]


def test_each_record_shows_its_own_entries_newest_first(client, make):
    acme = make.organization()
    ada = make.contact(acme)
    bo = make.contact(acme)
    hers = make.deal(acme, contact_id=ada["id"])
    other = make.deal(acme, contact_id=bo["id"])
    elsewhere = make.contact()

    def log(day, text, **record):
        make.activity(description=text, occurred_at=f"2026-12-{day:02d}T09:00", **record)

    log(1, "on Ada", contact_id=ada["id"])
    log(3, "on her deal", deal_id=hers["id"])
    log(2, "on Bo", contact_id=bo["id"])
    log(4, "on the other deal", deal_id=other["id"])
    log(5, "elsewhere", contact_id=elsewhere["id"])
    client.patch(f"/api/deals/{hers['id']}", json={"stage": "proposal"})

    move = "Moved from New to Proposal"
    assert texts(client, f"organizations/{acme['id']}") == [
        move,
        "on the other deal",
        "on her deal",
        "on Bo",
        "on Ada",
    ]
    assert texts(client, f"contacts/{ada['id']}") == [move, "on her deal", "on Ada"]
    assert texts(client, f"deals/{hers['id']}") == [move, "on her deal"]


def test_timeline_of_a_missing_record(client):
    for area in ("organizations", "contacts", "deals"):
        assert client.get(f"/api/{area}/99/timeline").status_code == 404
