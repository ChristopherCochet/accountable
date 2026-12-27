from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import Db, get_now
from app.features.activities.schemas import Activity
from app.features.contacts import schemas
from app.features.contacts.service import ContactService
from app.schemas import DeleteImpact

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


def get_service(connection: Db, now: Annotated[datetime, Depends(get_now)]) -> ContactService:
    return ContactService(connection, now)


Service = Annotated[ContactService, Depends(get_service)]


@router.get("", response_model=list[schemas.Contact])
def list_contacts(service: Service, status: schemas.Status | None = None):
    return service.list(status)


@router.post("", response_model=schemas.Contact, status_code=201)
def create_contact(data: schemas.ContactCreate, service: Service):
    return service.create(data)


@router.get("/{contact_id}", response_model=schemas.ContactDetail)
def get_contact(contact_id: int, service: Service):
    return service.detail(contact_id)


@router.patch("/{contact_id}", response_model=schemas.Contact)
def update_contact(contact_id: int, data: schemas.ContactUpdate, service: Service):
    return service.update(contact_id, data)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, service: Service) -> None:
    service.delete(contact_id)


@router.get("/{contact_id}/delete-impact", response_model=DeleteImpact)
def contact_delete_impact(contact_id: int, service: Service):
    return service.delete_impact(contact_id)


@router.get("/{contact_id}/timeline", response_model=list[Activity])
def contact_timeline(contact_id: int, service: Service):
    return service.timeline(contact_id)
