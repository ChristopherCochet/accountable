"""Every dashboard figure, worked out from the deals and activities."""

from datetime import date

from sqlalchemy import Connection

from app import rules
from app.features.activities.repository import ActivityRepository
from app.features.deals.repository import DealRepository

MONTHS = 12
RECENT = 10
TOP = 5
# Lost deals are left out: we don't know where they dropped.
FUNNEL_STAGES = ("new", "qualified", "proposal", "negotiation", "won")


def last_months(today: date, count: int = MONTHS) -> list[str]:
    """ "2026-01" to "2026-12", ending with the month of `today`."""
    this_month = today.year * 12 + today.month - 1
    return [f"{i // 12}-{i % 12 + 1:02d}" for i in range(this_month - count + 1, this_month + 1)]


def _total(deals) -> int:
    return sum(deal["value"] for deal in deals)


class DashboardService:
    def __init__(self, connection: Connection, today: date):
        self.today = today
        self.deals = DealRepository(connection)
        self.activities = ActivityRepository(connection)

    def get(self):
        deals = self.deals.list()
        follow_ups = self.activities.open_follow_ups()  # soonest first, so overdue lead
        won = [d for d in deals if d["stage"] == "won"]
        won_by_month = self._won_by_month(won)
        open_deals = [d for d in deals if rules.is_open(d["stage"])]
        return {
            "kpis": {
                "open_value": _total(open_deals),
                "expected_revenue": rules.expected_revenue(
                    (d["value"], d["probability"]) for d in open_deals
                ),
                "won_count": won_by_month[-1]["count"],
                "won_revenue": won_by_month[-1]["revenue"],
                "overdue_count": sum(a["follow_up_date"] < self.today for a in follow_ups),
            },
            "won_by_month": won_by_month,
            "funnel": self._funnel(deals),
            "follow_ups": follow_ups,
            "recent": self.activities.recent(RECENT),
            "top_deals": self._top_deals(won),
            "top_organizations": self._top_organizations(won),
        }

    def _won_by_month(self, won):
        result = []
        for month in last_months(self.today):
            in_month = [d for d in won if d["close_date"].isoformat().startswith(month)]
            result.append({"month": month, "count": len(in_month), "revenue": _total(in_month)})
        return result

    def _top_deals(self, won):
        """The biggest won deals of all time."""
        return sorted(won, key=lambda d: (-d["value"], d["name"]))[:TOP]

    def _top_organizations(self, won):
        """Organizations ranked by the total value of their won deals."""
        totals = {}
        for deal in won:
            key = deal["organization_id"]
            entry = totals.setdefault(
                key, {"id": key, "name": deal["organization_name"], "value": 0, "count": 0}
            )
            entry["value"] += deal["value"]
            entry["count"] += 1
        return sorted(totals.values(), key=lambda o: (-o["value"], o["name"]))[:TOP]

    def _funnel(self, deals):
        """A deal counts toward its own stage and every earlier one."""
        result = []
        for index, stage in enumerate(FUNNEL_STAGES):
            reached = [d for d in deals if d["stage"] in FUNNEL_STAGES[index:]]
            result.append({"stage": stage, "value": _total(reached), "count": len(reached)})
        return result
