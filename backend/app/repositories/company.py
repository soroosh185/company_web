"""Company + Category repositories."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.category import Category
from app.models.company import Company
from app.repositories.base import BaseRepository


class CompanyRepository(BaseRepository[Company]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(Company, session)

    async def get_by_slug(self, slug: str) -> Company | None:
        stmt = (
            select(Company)
            .where(Company.slug == slug)
            .options(selectinload(Company.products))
        )
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def get_by_user_id(self, user_id: int) -> Company | None:
        return await self.get_by(user_id=user_id)

    async def list_public(
        self,
        *,
        page: int,
        page_size: int,
        country: str | None = None,
        city: str | None = None,
        search: str | None = None,
        order_by: str = "name",
    ) -> tuple[list[Company], int]:
        stmt = select(Company).where(Company.is_published.is_(True))
        count_stmt = select(Company).where(Company.is_published.is_(True))

        if country:
            stmt = stmt.where(Company.country.ilike(f"{country}%"))
            count_stmt = count_stmt.where(Company.country.ilike(f"{country}%"))
        if city:
            stmt = stmt.where(Company.city.ilike(f"{city}%"))
            count_stmt = count_stmt.where(Company.city.ilike(f"{city}%"))
        if search:
            pattern = f"%{search}%"
            stmt = stmt.where(
                Company.name.ilike(pattern)
                | Company.country.ilike(pattern)
                | Company.city.ilike(pattern)
                | Company.booth_number.ilike(pattern)
                | Company.description.ilike(pattern)
            )
            count_stmt = count_stmt.where(
                Company.name.ilike(pattern)
                | Company.country.ilike(pattern)
                | Company.city.ilike(pattern)
                | Company.booth_number.ilike(pattern)
                | Company.description.ilike(pattern)
            )

        order_column = {
            "name": Company.name,
            "created_at": Company.created_at,
            "updated_at": Company.updated_at,
        }.get(order_by, Company.name)
        stmt = stmt.order_by(order_column)

        rows, total = await self.paginate(stmt, page=page, page_size=page_size, count_stmt=count_stmt)
        return list(rows), total

    async def count(self) -> int:
        return len(await self.list_all())


class CategoryRepository(BaseRepository[Category]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(Category, session)

    async def get_by_slug(self, slug: str) -> Category | None:
        return await self.get_by(slug=slug)

    async def list_with_counts(self, category_ids_with_counts: dict[int, int]) -> list[Category]:
        rows = await self.list_all(order_by=Category.name)
        return rows