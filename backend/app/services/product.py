"""Product business logic: create / update / delete with nested media."""
from __future__ import annotations

from fastapi import HTTPException, status

from app.models.company import Company
from app.models.product import (
    Product,
    ProductFile,
    ProductImage,
    ProductVideo,
)
from app.repositories.company import CategoryRepository
from app.repositories.product import ProductRepository
from app.schemas.product import ProductCreate, ProductUpdate
from app.utils.helpers import slugify


class ProductService:
    def __init__(
        self,
        repo: ProductRepository,
        categories: CategoryRepository,
    ) -> None:
        self.repo = repo
        self.categories = categories

    async def _unique_slug(self, base: str) -> str:
        slug = slugify(base, max_length=180)
        candidate, counter = slug, 1
        while await self.repo.get_by(slug=candidate) is not None:
            counter += 1
            candidate = f"{slug}-{counter}"
        return candidate

    async def _validate_category(self, category_id: int | None) -> None:
        if category_id is None:
            return
        if await self.categories.get(category_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Category not found.")

    async def create(
        self, company: Company, payload: ProductCreate
    ) -> Product:
        await self._validate_category(payload.category_id)
        product = Product(
            company_id=company.id,
            category_id=payload.category_id,
            title=payload.title,
            slug=await self._unique_slug(payload.title),
            description=payload.description,
            brand=payload.brand,
            model=payload.model,
            specifications=payload.specifications or {},
            main_image=payload.main_image,
            is_published=payload.is_published,
        )
        product.images = [
            ProductImage(url=url, position=i, alt_text=payload.title)
            for i, url in enumerate(payload.gallery_images)
        ]
        product.videos = [
            ProductVideo(url=v["url"], title=v.get("title"), position=i)
            for i, v in enumerate(payload.videos)
        ]
        product.files = [
            ProductFile(
                file_type=f.get("file_type", "catalog"),
                file_url=f["file_url"],
                file_name=f.get("file_name"),
                file_size=f.get("file_size"),
            )
            for f in payload.files
        ]
        return await self.repo.create(product)

    async def update(
        self, product: Product, payload: ProductUpdate
    ) -> Product:
        data = payload.model_dump(exclude_unset=True)
        if "title" in data and data["title"] != product.title:
            product.title = data["title"]
            product.slug = await self._unique_slug(data["title"])
        if "category_id" in data:
            await self._validate_category(data["category_id"])
        if "specifications" in data:
            data["specifications"] = data["specifications"] or {}

        for key, value in data.items():
            if key == "title":
                continue
            setattr(product, key, value)
        await self.repo.session.commit()
        await self.repo.session.refresh(product)
        return product

    async def replace_media_from_uploads(
        self,
        product: Product,
        gallery_images: list[str] | None = None,
        videos: list[dict] | None = None,
        files: list[dict] | None = None,
    ) -> Product:
        """Allow a company to manage media after creation (PATCH endpoints)."""
        if gallery_images is not None:
            product.images.clear()
            product.images = [
                ProductImage(url=url, position=i, alt_text=product.title)
                for i, url in enumerate(gallery_images)
            ]
        if videos is not None:
            product.videos.clear()
            product.videos = [
                ProductVideo(url=v["url"], title=v.get("title"), position=i)
                for i, v in enumerate(videos)
            ]
        if files is not None:
            product.files.clear()
            product.files = [
                ProductFile(
                    file_type=f.get("file_type", "catalog"),
                    file_url=f["file_url"],
                    file_name=f.get("file_name"),
                    file_size=f.get("file_size"),
                )
                for f in files
            ]
        await self.repo.session.commit()
        await self.repo.session.refresh(product)
        return product