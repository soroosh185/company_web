"""Generic async repository with common CRUD operations.

Each domain repository extends BaseRepository and may add domain-specific
queries without duplicating the standard CRUD surface.
"""
from __future__ import annotations

import math
from collections.abc import Sequence
from typing import Any, Generic, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.base import Base

ModelType = TypeVar("ModelType", bound=Base)


class BaseRepository(Generic[ModelType]):
    def __init__(self, model: type[ModelType], session: AsyncSession) -> None:
        self.model = model
        self.session = session

    # ─── Read ────────────────────────────────────────────────────
    async def get(self, obj_id: int) -> ModelType | None:
        return await self.session.get(self.model, obj_id)

    async def get_by(self, **kwargs: Any) -> ModelType | None:
        stmt = select(self.model).filter_by(**kwargs).limit(1)
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def list_all(
        self, *, order_by: Any | None = None, limit: int | None = None
    ) -> Sequence[ModelType]:
        stmt = select(self.model)
        if order_by is not None:
            stmt = stmt.order_by(order_by)
        if limit is not None:
            stmt = stmt.limit(limit)
        return (await self.session.execute(stmt)).scalars().all()

    async def paginate(
        self,
        stmt: Select,
        *,
        page: int,
        page_size: int,
        count_stmt: Select | None = None,
    ) -> tuple[Sequence[ModelType], int]:
        """Apply pagination to a select statement; returns (rows, total)."""
        page = max(page, 1)
        page_size = min(max(page_size, 1), 100)
        count_source = count_stmt if count_stmt is not None else stmt.order_by(None)
        total = (
            await self.session.execute(select(func.count()).select_from(count_source.subquery()))
        ).scalar_one()
        stmt = stmt.offset((page - 1) * page_size).limit(page_size)
        rows = (await self.session.execute(stmt)).scalars().unique().all()
        return rows, total

    def pagination_meta(self, page: int, page_size: int, total: int) -> dict[str, int]:
        return {
            "total": total,
            "page": page,
            "page_size": page_size,
            "pages": math.ceil(total / page_size) if page_size else 0,
        }

    # ─── Write ───────────────────────────────────────────────────
    async def create(self, obj: ModelType) -> ModelType:
        self.session.add(obj)
        await self.session.commit()
        await self.session.refresh(obj)
        return obj

    async def update(self, obj: ModelType, /, **values: Any) -> ModelType:
        for key, value in values.items():
            if value is not None:
                setattr(obj, key, value)
        await self.session.commit()
        await self.session.refresh(obj)
        return obj

    async def delete(self, obj: ModelType) -> None:
        await self.session.delete(obj)
        await self.session.commit()