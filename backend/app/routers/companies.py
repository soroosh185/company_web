"""Public + owner company endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select

from app.dependencies.auth import CurrentUser, CurrentCompany, DatabaseSession, get_company_service
from app.models.company import Company
from app.models.product import Product
from app.repositories.company import CompanyRepository
from app.repositories.product import ProductRepository
from app.schemas.common import Page, Message
from app.schemas.company import (
    CompanyCreate,
    CompanyDetailResponse,
    CompanyResponse,
    CompanyUpdate,
    ProductSummary,
)
from app.services.company import CompanyService

router = APIRouter(prefix="/companies", tags=["companies"])

PageOut = Page[CompanyResponse]


async def _product_counts(session) -> dict[int, int]:  # noqa: ANN001
    rows = await session.execute(
        select(Product.company_id, func.count(Product.id))
        .where(Product.is_published.is_(True))
        .group_by(Product.company_id)
    )
    return {cid: count for cid, count in rows.all()}


async def _serialize_company(
    session, company: Company, with_products: bool = False
) -> dict:
    counts = await _product_counts(session)
    base = CompanyResponse.model_validate(company).model_dump()
    base["product_count"] = counts.get(company.id, 0)
    if with_products:
        prods = [
            ProductSummary.model_validate(p).model_dump()
            for p in sorted(company.products, key=lambda x: x.created_at, reverse=True)
        ]
        base["products"] = prods
    return base


# ─── Public ─────────────────────────────────────────────────


@router.get("", response_model=Page[dict])
async def list_companies(
    session: DatabaseSession,
    page: int = 1,
    page_size: int = 12,
    country: str | None = None,
    city: str | None = None,
    search: str | None = None,
    sort: str = "name",
) -> Page[dict]:
    rows, total = await CompanyRepository(session).list_public(
        page=page,
        page_size=page_size,
        country=country,
        city=city,
        search=search,
        order_by=sort,
    )
    items = [await _serialize_company(session, c) for c in rows]
    return Page.create(items, total, page, page_size)


@router.get("/countries", response_model=list[str])
async def list_countries(session: DatabaseSession) -> list[str]:
    rows = await session.execute(
        select(Company.country)
        .where(Company.country.is_not(None), Company.is_published.is_(True))
        .distinct()
        .order_by(Company.country)
    )
    return [r[0] for r in rows.all()]


@router.get("/{slug}", response_model=dict)
async def get_company(slug: str, session: DatabaseSession) -> dict:
    company = await CompanyRepository(session).get_by_slug(slug)
    if company is None or not company.is_published:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company not found.")
    return await _serialize_company(session, company, with_products=True)


# ─── Owner (requires auth) ─────────────────────────────────


@router.post(
    "", response_model=CompanyResponse, status_code=status.HTTP_201_CREATED
)
async def create_company(
    payload: CompanyCreate,
    user: CurrentUser,
    service: CompanyService = Depends(get_company_service),
) -> CompanyResponse:
    company = await service.create_for_user(user, payload)
    return CompanyResponse.model_validate(company)


@router.patch("/me", response_model=CompanyResponse)
async def update_my_company(
    payload: CompanyUpdate,
    company: CurrentCompany,
    service: CompanyService = Depends(get_company_service),
) -> CompanyResponse:
    updated = await service.update(company, payload)
    return CompanyResponse.model_validate(updated)


@router.post("/me/logo", response_model=CompanyResponse)
async def upload_logo(
    logo_url: str,
    company: CurrentCompany,
    session: DatabaseSession,
) -> CompanyResponse:
    company.logo = logo_url
    await session.commit()
    await session.refresh(company)
    return CompanyResponse.model_validate(company)


@router.post("/me/cover", response_model=CompanyResponse)
async def upload_cover(
    cover_url: str,
    company: CurrentCompany,
    session: DatabaseSession,
) -> CompanyResponse:
    company.cover = cover_url
    await session.commit()
    await session.refresh(company)
    return CompanyResponse.model_validate(company)