from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import Db, get_today
from app.features.dashboard import schemas
from app.features.dashboard.service import DashboardService

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.Dashboard)
def get_dashboard(connection: Db, today: Annotated[date, Depends(get_today)]):
    return DashboardService(connection, today).get()
