from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import Db
from app.features.activities import schemas
from app.features.activities.service import ActivityService

router = APIRouter(prefix="/api/activities", tags=["activities"])


def get_service(connection: Db) -> ActivityService:
    return ActivityService(connection)


Service = Annotated[ActivityService, Depends(get_service)]


@router.post("", response_model=schemas.Activity, status_code=201)
def create_activity(data: schemas.ActivityCreate, service: Service):
    return service.create(data)


@router.patch("/{activity_id}", response_model=schemas.Activity)
def update_activity(activity_id: int, data: schemas.ActivityUpdate, service: Service):
    return service.update(activity_id, data)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, service: Service) -> None:
    service.delete(activity_id)
