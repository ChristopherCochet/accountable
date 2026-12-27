from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import Db
from app.features.activities.schemas import Activity
from app.features.organizations import schemas
from app.features.organizations.service import OrganizationService
from app.schemas import DeleteImpact

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


def get_service(connection: Db) -> OrganizationService:
    return OrganizationService(connection)


Service = Annotated[OrganizationService, Depends(get_service)]


@router.get("", response_model=list[schemas.Organization])
def list_organizations(service: Service):
    return service.list()


@router.post("", response_model=schemas.Organization, status_code=201)
def create_organization(data: schemas.OrganizationCreate, service: Service):
    return service.create(data)


@router.get("/{organization_id}", response_model=schemas.OrganizationDetail)
def get_organization(organization_id: int, service: Service):
    return service.detail(organization_id)


@router.patch("/{organization_id}", response_model=schemas.Organization)
def update_organization(organization_id: int, data: schemas.OrganizationUpdate, service: Service):
    return service.update(organization_id, data)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, service: Service) -> None:
    service.delete(organization_id)


@router.get("/{organization_id}/delete-impact", response_model=DeleteImpact)
def organization_delete_impact(organization_id: int, service: Service):
    return service.delete_impact(organization_id)


@router.get("/{organization_id}/timeline", response_model=list[Activity])
def organization_timeline(organization_id: int, service: Service):
    return service.timeline(organization_id)
