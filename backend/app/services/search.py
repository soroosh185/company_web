"""Global search across companies and products."""
from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.company import Company
from app.models.product import Product
from app.repositories.base import BaseRepository


class SearchService:
    """Filters the corpus by keyword and returns unified results."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.company_repo = BaseRepository(Company, session)
        self.product_repo = BaseRepository(Product, session)

    @staticmethod
    def _pattern(query: str) -> str:
        return f"%{query.strip()}%"

    async def search(
        self,
        query: str,
        *,
        kind: str | None = None,  # companies | products | all
        country: str | None = None,
        category_id: int | None = None,
        brand: str | None = None,
        booth_number: str | None = None,
        limit: int = 20,
    ) -> dict:
        pattern = self._pattern(query)
        results: dict = {"companies": [], "products": []}

        show_companies = kind in (None, "all", "companies")
        show_products = kind in (None, "all", "products")

        if show_companies:
            stmt = select(Company).where(Company.is_published.is_(True))
            conds = [
                Company.name.ilike(pattern),
                Company.country.ilike(pattern),
                Company.city.ilike(pattern),
                Company.booth_number.ilike(pattern),
                Company.description.ilike(pattern),
            ]
            if country:
                conds.append(Company.country.ilike(f"%{country}%"))
            if booth_number:
                conds.append(Company.booth_number.ilike(f"%{booth_number}%"))
            stmt = stmt.where(or_(*conds)).order_by(Company.name).limit(limit)
            results["companies"] = list(
                (await self.session.execute(stmt)).scalars().unique().all()
            )

        if show_products:
            stmt = (
                select(Product)
                .join(Product.company)
                .where(
                    Product.is_published.is_(True),
                    Company.is_published.is_(True),
                )
                .options(
                    selectinload(Product.company),
                    selectinload(Product.category),
                )
            )
            conds = [
                Product.title.ilike(pattern),
                Product.brand.ilike(pattern),
                Product.model.ilike(pattern),
                Product.description.ilike(pattern),
                Company.name.ilike(pattern),
            ]
            if country:
                conds.append(Company.country.ilike(f"%{country}%"))
            if brand:
                conds.append(Product.brand.ilike(f"%{brand}%"))
            if category_id is not None:
                conds.append(Product.category_id == category_id)
            if booth_number:
                conds.append(Company.booth_number.ilike(f"%{booth_number}%"))
            stmt = stmt.where(or_(*conds)).order_by(Product.created_at.desc()).limit(limit)
            results["products"] = list(
                (await self.session.execute(stmt)).scalars().unique().all()
            )

        results["total"] = len(results["companies"]) + len(results["products"])
        return results