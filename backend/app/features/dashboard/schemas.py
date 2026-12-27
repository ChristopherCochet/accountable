from pydantic import BaseModel

from app.features.activities.schemas import Activity
from app.features.deals.schemas import Stage


class Kpis(BaseModel):
    open_value: int
    expected_revenue: int
    won_count: int  # this month
    won_revenue: int  # this month
    overdue_count: int


class Month(BaseModel):
    month: str  # "2026-12"
    count: int
    revenue: int


class FunnelStage(BaseModel):
    stage: Stage
    value: int
    count: int


class Dashboard(BaseModel):
    kpis: Kpis
    won_by_month: list[Month]
    funnel: list[FunnelStage]
    follow_ups: list[Activity]
    recent: list[Activity]
