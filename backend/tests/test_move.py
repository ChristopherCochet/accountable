import pytest
from sqlalchemy import select

from app.db import activities
from app.features.activities.repository import ActivityRepository


@pytest.fixture
def board(make):
    """Three cards in New, top to bottom: a, b, c."""
    return {name: make.deal(name=name) for name in ("c", "b", "a")}


def move(client, deal, stage, position):
    body = {"stage": stage, "position": position}
    response = client.post(f"/api/deals/{deal['id']}/move", json=body)
    assert response.status_code == 200, response.text
    return response.json()


def column(client, stage):
    deals = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    deals.sort(key=lambda d: d["position"])
    assert [d["position"] for d in deals] == list(range(len(deals)))  # no gaps
    return "".join(d["name"] for d in deals)


def entries(query):
    return [row["description"] for row in query(select(activities))]


@pytest.mark.parametrize(
    "name, position, expected",
    [("c", 0, "cab"), ("a", 1, "bac"), ("a", 2, "bca"), ("c", 1, "acb"), ("a", 99, "bca")],
)
def test_moving_within_a_column(client, board, query, name, position, expected):
    move(client, board[name], "new", position)
    assert column(client, "new") == expected
    assert entries(query) == []  # only a change of stage is logged


@pytest.mark.parametrize("position, expected", [(0, "bxy"), (1, "xby"), (2, "xyb")])
def test_moving_to_the_top_middle_and_bottom(client, board, make, position, expected):
    make.deal(name="y", stage="qualified")
    make.deal(name="x", stage="qualified")
    returned = move(client, board["b"], "qualified", position)
    assert column(client, "qualified") == expected
    assert column(client, "new") == "ac"
    assert {d["name"] for d in returned} == {"a", "b", "c", "x", "y"}


def test_moving_to_an_empty_column_applies_the_stage_rules(client, board, query):
    move(client, board["a"], "won", 0)
    deal = client.get(f"/api/deals/{board['a']['id']}").json()
    assert (deal["probability"], deal["close_date"]) == (100, "2026-12-15")
    assert column(client, "won") == "a"
    assert entries(query) == ["Moved from New to Won"]

    move(client, board["a"], "proposal", 0)
    deal = client.get(f"/api/deals/{board['a']['id']}").json()
    assert (deal["probability"], deal["close_date"]) == (50, "2026-12-15")


def test_a_failure_halfway_changes_nothing(client, board, monkeypatch, query):
    def fail(*_args, **_kwargs):
        raise RuntimeError("boom")

    monkeypatch.setattr(ActivityRepository, "add_system", fail)
    with pytest.raises(RuntimeError):
        move(client, board["a"], "won", 0)
    assert column(client, "new") == "abc"
    assert column(client, "won") == ""
    assert entries(query) == []


def test_bad_moves_are_refused(client, board):
    url = f"/api/deals/{board['a']['id']}/move"
    for body in ({"stage": "nope", "position": 0}, {"stage": "new", "position": -1}, {}):
        assert client.post(url, json=body).status_code == 422
    response = client.post("/api/deals/999/move", json={"stage": "new", "position": 0})
    assert response.status_code == 404
