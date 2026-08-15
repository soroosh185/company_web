"""Company dashboard endpoints (authenticated)."""
from __future__ import annotations

from fastapi import APIRouter

from app.dependencies.auth import CurrentCompany, CurrentUser, DatabaseSession
from app.models.company import Company
from app.repositories.company import CompanyRepository
from app.repositories.product import ProductRepository
from app.schemas.company import CompanyResponse
from app.schemas.product import ProductListResponse
from app.routers.products import _serialize_list

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=dict)
async def dashboard_stats(
    company: CurrentCompany, session: DatabaseSession, user: CurrentUser
) -> dict:
    repo = ProductRepository(session)
    counts = await repo.counts_by_company(company.id)
    recent = await repo.by_company(company.id, published_only=False)
    recent = recent[:5]

    return {
        "user": {
            "email": user.email,
            "full_name": user.full_name,
        },
        "company": CompanyResponse.model_validate(company).model_dump(),
        "stats": {
            "products": counts["total"],
            "published": counts["published"],
            "drafts": counts["total"] - counts["published"],
        },
        "recent_products": [_serialize_list(p) for p in recent],
    }