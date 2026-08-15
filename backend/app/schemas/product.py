"""Category + Product schemas."""
from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


# ─── Categories ───────────────────────────────────────────


class CategoryBase(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = Field(None, max_length=1000)
    icon: str | None = Field(None, max_length=50)


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    created_at: datetime
    product_count: int = 0


# ─── Products ─────────────────────────────────────────────


class MediaItem(BaseModel):
    url: str
    alt_text: str | None = None
    title: str | None = None
    position: int = 0
    file_type: str | None = None
    file_name: str | None = None
    file_size: int | None = None


class ProductCreate(BaseModel):
    title: str = Field(min_length=2, max_length=250)
    description: str | None = Field(None, max_length=20000)
    category_id: int | None = None
    brand: str | None = Field(None, max_length=150)
    model: str | None = Field(None, max_length=150)
    specifications: dict[str, str] | None = None
    main_image: str | None = None
    gallery_images: list[str] = []
    videos: list[dict] = []  # {"url": ..., "title": ...}
    files: list[dict] = []   # {"file_type","file_url","file_name","file_size"}
    is_published: bool = True

    @field_validator("specifications")
    @classmethod
    def _spec_keys(cls, value: dict | None) -> dict | None:
        if value:
            return {str(k): str(v) for k, v in value.items()}
        return {}


class ProductUpdate(BaseModel):
    title: str | None = Field(None, min_length=2, max_length=250)
    description: str | None = Field(None, max_length=20000)
    category_id: int | None = None
    brand: str | None = Field(None, max_length=150)
    model: str | None = Field(None, max_length=150)
    specifications: dict[str, str] | None = None
    main_image: str | None = None
    is_published: bool | None = None


class ProductListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    description: str | None
    brand: str | None
    model: str | None
    main_image: str | None
    is_published: bool
    created_at: datetime
    company_name: str | None = None
    company_slug: str | None = None
    category_name: str | None = None


class ProductDetailResponse(ProductListResponse):
    specifications: dict[str, str] = {}
    category_id: int | None
    images: list[MediaItem] = []
    videos: list[MediaItem] = []
    files: list[MediaItem] = []
    company_logo: str | None = None
    company_country: str | None = None