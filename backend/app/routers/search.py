"""Global search endpoint."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.dependencies.auth import DatabaseSession
from app.schemas.company import CompanyResponse
from app.schemas.product import ProductListResponse
from app.services.search import SearchService

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=dict)
async def global_search(
    session: DatabaseSession,
    q: str = Query(..., min_length=1, max_length=120),
    kind: str | None = Query(None, pattern="^(companies|products|all)$"),
    country: str | None = None,
    category_id: int | None = None,
    brand: str | None = None,
    booth_number: str | None = None,
    limit: int = Query(20, ge=1, le=50),
) -> dict:
    service = SearchService(session)
    results = await service.search(
        q.strip(),
        kind=kind,
        country=country,
        category_id=category_id,
        brand=brand,
        booth_number=booth_number,
        limit=limit,
    )
    companies = [
        CompanyResponse.model_validate(c)
        .model_copy(update={"product_count": 0})
        .model_dump()
        for c in results["companies"]
    ]
    products = [
        ProductListResponse.model_validate(p).model_dump(
            exclude={"category_name", "company_name", "company_slug"}
        )
        for p in results["products"]
    ]
    for idx, p in enumerate(results["products"]):
        if p.company:
            products[idx]["company_name"] = p.company.name
            products[idx]["company_slug"] = p.company.slug
        if p.category:
            products[idx]["category_name"] = p.category.name

    return {
        "query": q.strip(),
        "companies": companies,
        "products": products,
        "total": results["total"],
    }