import json
from datetime import date
from pathlib import Path

import pytest

from app import rules

CASES = json.loads((Path(__file__).parents[2] / "shared" / "rule-cases.json").read_text())
TODAY = date.fromisoformat(CASES["today"])


def test_default_probability_for_each_stage():
    assert CASES["defaultProbability"] == rules.DEFAULT_PROBABILITY


@pytest.mark.parametrize("case", CASES["deals"], ids=lambda case: case["name"])
def test_open_late_and_expected_revenue(case):
    close_date = date.fromisoformat(case["close_date"])
    assert rules.is_open(case["stage"]) == case["open"]
    assert rules.is_late(case["stage"], close_date, TODAY) == case["late"]
    assert rules.expected_revenue([(case["value"], case["probability"])]) == case["expected"]


def test_a_total_is_rounded_once():
    pairs = [(case["value"], case["probability"]) for case in CASES["deals"]]
    assert rules.expected_revenue(pairs) == CASES["total"]["expected"]
