"""Each figure against a small example worked out by hand. Today is 2026-12-15."""

from datetime import date

from app.features.dashboard.service import last_months


def dashboard(client):
    response = client.get("/api/dashboard")
    assert response.status_code == 200
    return response.json()


def example(make):
    acme = make.organization()
    deals = [
        ("new", 1000, "2027-01-01", None),
        ("proposal", 4000, "2027-01-01", 60),
        ("negotiation", 2000, "2026-01-01", None),
        ("won", 500, "2026-12-01", None),
        ("won", 700, "2026-12-15", None),
        ("won", 900, "2026-01-31", None),
        ("won", 800, "2025-12-31", None),  # 12 months back: off the charts
        ("lost", 9999, "2026-12-01", None),
    ]
    for stage, value, close_date, probability in deals:
        extra = {} if probability is None else {"probability": probability}
        make.deal(acme, stage=stage, value=value, close_date=close_date, **extra)
    return acme


def test_key_figures(client, make):
    example(make)
    assert dashboard(client)["kpis"] == {
        "open_value": 7000,
        "expected_revenue": 4000,  # 100 + 2400 + 1500
        "won_count": 2,
        "won_revenue": 1200,
        "overdue_count": 0,
    }


def test_won_by_month_shows_empty_months_as_zero(client, make):
    example(make)
    months = dashboard(client)["won_by_month"]
    assert [m["month"] for m in months][0::11] == ["2026-01", "2026-12"]
    assert [m["count"] for m in months] == [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]
    assert [m["revenue"] for m in months] == [900] + [0] * 10 + [1200]


def test_months_cross_the_year_end():
    months = last_months(date(2027, 2, 1))
    assert (months[0], months[9], months[10], months[11]) == (
        "2026-03",
        "2026-12",
        "2027-01",
        "2027-02",
    )


def test_the_funnel_adds_up_later_stages_and_leaves_out_lost(client, make):
    example(make)
    funnel = dashboard(client)["funnel"]
    assert [(f["stage"], f["value"], f["count"]) for f in funnel] == [
        ("new", 9900, 7),
        ("qualified", 8900, 6),
        ("proposal", 8900, 6),
        ("negotiation", 4900, 5),
        ("won", 2900, 4),
    ]


def test_follow_ups_overdue_first_and_done_ones_gone(client, make):
    ada = make.contact()
    for text, due, done in [
        ("later", "2026-12-20", False),
        ("today", "2026-12-15", False),
        ("overdue", "2026-12-01", False),
        ("finished", "2026-12-01", True),
    ]:
        make.activity(
            contact_id=ada["id"], description=text, follow_up_date=due, follow_up_done=done
        )
    result = dashboard(client)
    assert [f["description"] for f in result["follow_ups"]] == ["overdue", "today", "later"]
    assert result["follow_ups"][0]["about_name"] == ada["name"]
    assert result["kpis"]["overdue_count"] == 1


def test_recent_activity_is_the_latest_ten(client, make):
    deal = make.deal()
    for day in range(1, 13):
        make.activity(
            deal_id=deal["id"], description=str(day), occurred_at=f"2026-11-{day:02d}T09:00"
        )
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"})  # a system entry, now
    recent = dashboard(client)["recent"]
    assert len(recent) == 10
    assert [r["description"] for r in recent][:3] == ["Moved from New to Won", "12", "11"]


def test_the_top_won_deals_and_organizations(client, make):
    for number in range(1, 7):
        organization = make.organization(name=f"Org {number}")
        make.deal(organization, name=f"Deal {number}", stage="won", value=number * 100)
        make.deal(organization, stage="new", value=9999)  # open: not counted
    make.deal(organization, name="Small", stage="won", value=50)
    result = dashboard(client)
    assert [d["name"] for d in result["top_deals"]] == [f"Deal {n}" for n in (6, 5, 4, 3, 2)]
    assert [(o["name"], o["value"], o["count"]) for o in result["top_organizations"]][:2] == [
        ("Org 6", 650, 2),
        ("Org 5", 500, 1),
    ]
    assert len(result["top_organizations"]) == 5


def test_an_empty_database(client):
    result = dashboard(client)
    assert set(result["kpis"].values()) == {0}
    assert len(result["won_by_month"]) == 12
    assert [f["value"] for f in result["funnel"]] == [0] * 5
    assert result["follow_ups"] == result["recent"] == []
    assert result["top_deals"] == result["top_organizations"] == []
