"""Product repository."""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.category import Category
from app.models.company import Company
from app.models.product import Product
from app.repositories.base import BaseRepository


class ProductRepository(BaseRepository[Product]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(Product, session)

    def _base_stmt(self, public_only: bool = True):
        stmt = (
            select(Product)
            .join(Product.company)
            .options(
                selectinload(Product.images),
                selectinload(Product.videos),
                selectinload(Product.files),
                selectinload(Product.category),
                selectinload(Product.company),
            )
        )
        if public_only:
            stmt = stmt.where(
                Product.is_published.is_(True), Company.is_published.is_(True)
            )
        return stmt

    async def get_public_by_slug(self, slug: str) -> Product | None:
        stmt = self._base_stmt(public_only=True).where(Product.slug == slug)
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def get_owned(self, product_id: int, company_id: int) -> Product | None:
        stmt = (
            select(Product)
            .options(
                selectinload(Product.images),
                selectinload(Product.videos),
                selectinload(Product.files),
                selectinload(Product.category),
            )
            .where(Product.id == product_id, Product.company_id == company_id)
        )
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def list_public(
        self,
        *,
        page: int,
        page_size: int,
        category_id: int | None = None,
        company_id: int | None = None,
        search: str | None = None,
        brand: str | None = None,
        order_by: str = "created_at",
    ) -> tuple[list[Product], int]:
        stmt = self._base_stmt(public_only=True)
        conditions = []
        if category_id is not None:
            conditions.append(Product.category_id == category_id)
        if company_id is not None:
            conditions.append(Product.company_id == company_id)
        if brand:
            conditions.append(Product.brand.ilike(brand))
        if search:
            pattern = f"%{search}%"
            conditions.append(
                Product.title.ilike(pattern)
                | Product.brand.ilike(pattern)
                | Product.model.ilike(pattern)
                | Product.description.ilike(pattern)
                | Company.name.ilike(pattern)
            )
        for cond in conditions:
            stmt = stmt.where(cond)

        order_column = {
            "created_at": Product.created_at.desc(),
            "title": Product.title,
            "brand": Product.brand,
        }.get(order_by, Product.created_at.desc())
        stmt = stmt.order_by(order_column)
        count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())

        rows, total = await self.paginate(stmt, page=page, page_size=page_size, count_stmt=count_stmt)
        return list(rows), total

    async def related(self, product: Product, limit: int = 4) -> list[Product]:
        stmt = self._base_stmt(public_only=True)
        conds = []
        if product.category_id is not None:
            conds.append(Product.category_id == product.category_id)
        if product.brand:
            conds.append(Product.brand == product.brand)
        where_and = None
        if conds:
            from sqlalchemy import or_

            where_and = or_(*conds)
            stmt = stmt.where(where_and, Product.id != product.id)
        else:
            stmt = stmt.where(Product.id != product.id)
        stmt = stmt.order_by(Product.created_at.desc()).limit(limit)
        return list((await self.session.execute(stmt)).scalars().unique().all())

    async def by_company(self, company_id: int, *, published_only: bool = True) -> list[Product]:
        stmt = (
            select(Product)
            .options(
                selectinload(Product.company),
                selectinload(Product.category),
                selectinload(Product.images),
            )
            .where(Product.company_id == company_id)
        )
        if published_only:
            stmt = stmt.where(Product.is_published.is_(True))
        stmt = stmt.order_by(Product.created_at.desc())
        return list((await self.session.execute(stmt)).scalars().all())

    async def counts_by_company(self, company_id: int) -> dict[str, int]:
        total = await self.session.scalar(
            select(func.count()).select_from(Product).where(Product.company_id == company_id)
        )
        published = await self.session.scalar(
            select(func.count())
            .select_from(Product)
            .where(Product.company_id == company_id, Product.is_published.is_(True))
        )
        return {"total": total or 0, "published": published or 0}

    async def categories_with_counts(self) -> list[tuple[Category, int]]:
        stmt = (
            select(Category, func.count(Product.id))
            .outerjoin(Product, Product.category_id == Category.id)
            .where(Product.is_published.is_(True))
            .group_by(Category.id)
            .order_by(func.count(Product.id).desc())
        )
        return list((await self.session.execute(stmt)).all())