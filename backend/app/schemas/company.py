"""Company schemas."""
from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


class CompanyBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    description: str | None = Field(None, max_length=8000)
    website: str | None = Field(None, max_length=255)
    email: str | None = Field(None, max_length=255)
    phone: str | None = Field(None, max_length=50)
    country: str | None = Field(None, max_length=100)
    city: str | None = Field(None, max_length=100)
    address: str | None = Field(None, max_length=500)
    booth_number: str | None = Field(None, max_length=50)
    founded_year: int | None = Field(None, ge=1000, le=2100)
    social_links: dict[str, str] | None = None

    @field_validator("website", "email")
    @classmethod
    def _clean_optional_str(cls, value: str | None) -> str | None:
        if value is not None and value == "":
            return None
        return value

    @field_validator("social_links")
    @classmethod
    def _clean_social(cls, value: dict | None) -> dict | None:
        if value is None:
            return {}
        return {k: v for k, v in value.items() if v}


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    """All fields optional for partial (PATCH) updates."""

    name: str | None = Field(None, min_length=2, max_length=200)
    description: str | None = Field(None, max_length=8000)
    website: str | None = Field(None, max_length=255)
    email: str | None = Field(None, max_length=255)
    phone: str | None = Field(None, max_length=50)
    country: str | None = Field(None, max_length=100)
    city: str | None = Field(None, max_length=100)
    address: str | None = Field(None, max_length=500)
    booth_number: str | None = Field(None, max_length=50)
    founded_year: int | None = Field(None, ge=1000, le=2100)
    social_links: dict[str, str] | None = None
    is_published: bool | None = None

    @field_validator("website", "email", mode="before")
    @classmethod
    def _empty_to_none(cls, value: object) -> object:
        if isinstance(value, str) and value.strip() == "":
            return None
        return value


class ProductSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    brand: str | None
    model: str | None
    main_image: str | None
    is_published: bool
    created_at: datetime


class CompanyResponse(CompanyBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    logo: str | None
    cover: str | None
    is_published: bool
    created_at: datetime
    updated_at: datetime
    product_count: int = 0


class CompanyDetailResponse(CompanyResponse):
    products: list[ProductSummary] = []