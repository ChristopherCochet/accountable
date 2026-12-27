from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import Db, get_now
from app.features.activities.schemas import Activity
from app.features.deals import schemas
from app.features.deals.service import DealService
from app.schemas import DeleteImpact

router = APIRouter(prefix="/api/deals", tags=["deals"])


def get_service(connection: Db, now: Annotated[datetime, Depends(get_now)]) -> DealService:
    return DealService(connection, now)


Service = Annotated[DealService, Depends(get_service)]


@router.get("", response_model=list[schemas.Deal])
def list_deals(service: Service):
    return service.list()


@router.post("", response_model=schemas.Deal, status_code=201)
def create_deal(data: schemas.DealCreate, service: Service):
    return service.create(data)


@router.get("/{deal_id}", response_model=schemas.Deal)
def get_deal(deal_id: int, service: Service):
    return service.get(deal_id)


@router.patch("/{deal_id}", response_model=schemas.Deal)
def update_deal(deal_id: int, data: schemas.DealUpdate, service: Service):
    return service.update(deal_id, data)


@router.post("/{deal_id}/move", response_model=list[schemas.Deal])
def move_deal(deal_id: int, data: schemas.DealMove, service: Service):
    return service.move(deal_id, data)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, service: Service) -> None:
    service.delete(deal_id)


@router.get("/{deal_id}/delete-impact", response_model=DeleteImpact)
def deal_delete_impact(deal_id: int, service: Service):
    return service.delete_impact(deal_id)


@router.get("/{deal_id}/timeline", response_model=list[Activity])
def deal_timeline(deal_id: int, service: Service):
    return service.timeline(deal_id)
