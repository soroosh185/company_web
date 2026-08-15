"""Categories endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from app.dependencies.auth import DatabaseSession
from app.repositories.product import ProductRepository
from app.schemas.product import CategoryResponse

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=list[CategoryResponse])
async def list_categories(session: DatabaseSession) -> list[CategoryResponse]:
    rows = await ProductRepository(session).categories_with_counts()
    return [
        CategoryResponse.model_validate(cat).model_copy(
            update={"product_count": count}
        )
        for cat, count in rows
    ]