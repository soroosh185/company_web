"""Product endpoints: public browsing + owner CRUD."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies.auth import (
    CurrentCompany,
    CurrentUser,
    DatabaseSession,
    get_product_service,
)
from app.models.product import Product
from app.repositories.product import ProductRepository
from app.schemas.common import Page, Message
from app.schemas.product import (
    MediaItem,
    ProductCreate,
    ProductDetailResponse,
    ProductListResponse,
    ProductUpdate,
)
from app.services.product import ProductService

router = APIRouter(prefix="/products", tags=["products"])


def _serialize_list(product: Product) -> dict:
    data = ProductListResponse.model_validate(product).model_dump()
    data["company_name"] = product.company.name if product.company else None
    data["company_slug"] = product.company.slug if product.company else None
    data["category_name"] = product.category.name if product.category else None
    return data


def _serialize_detail(product: Product) -> dict:
    data = _serialize_list(product)
    data["specifications"] = product.specifications or {}
    data["category_id"] = product.category_id
    data["images"] = [
        MediaItem(url=img.url, alt_text=img.alt_text, position=img.position).model_dump()
        for img in product.images
    ]
    data["videos"] = [
        MediaItem(url=v.url, title=v.title, position=v.position).model_dump()
        for v in product.videos
    ]
    data["files"] = [
        MediaItem(
            url=f.file_url,
            file_type=f.file_type,
            file_name=f.file_name,
            file_size=f.file_size,
        ).model_dump()
        for f in product.files
    ]
    if product.company:
        data["company_logo"] = product.company.logo
        data["company_country"] = product.company.country
    return data


# ─── Public ─────────────────────────────────────────────────


@router.get("", response_model=Page[dict])
async def list_products(
    session: DatabaseSession,
    page: int = 1,
    page_size: int = 12,
    category_id: int | None = None,
    company_id: int | None = None,
    search: str | None = None,
    brand: str | None = None,
    sort: str = "created_at",
) -> Page[dict]:
    rows, total = await ProductRepository(session).list_public(
        page=page,
        page_size=page_size,
        category_id=category_id,
        company_id=company_id,
        search=search,
        brand=brand,
        order_by=sort,
    )
    items = [_serialize_list(p) for p in rows]
    return Page.create(items, total, page, page_size)


@router.get("/search", response_model=Page[dict])
async def search_products(
    session: DatabaseSession,
    q: str = "",
    page: int = 1,
    page_size: int = 12,
) -> Page[dict]:
    rows, total = await ProductRepository(session).list_public(
        page=page, page_size=page_size, search=q or None
    )
    return Page.create([_serialize_list(p) for p in rows], total, page, page_size)


@router.get("/{slug}", response_model=dict)
async def get_product(slug: str, session: DatabaseSession) -> dict:
    product = await ProductRepository(session).get_public_by_slug(slug)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found.")
    return _serialize_detail(product)


@router.get("/{slug}/related", response_model=list[dict])
async def related_products(slug: str, session: DatabaseSession) -> list[dict]:
    product = await ProductRepository(session).get_public_by_slug(slug)
    if product is None:
        return []
    related = await ProductRepository(session).related(product)
    return [_serialize_list(p) for p in related]


# ─── Owner CRUD ────────────────────────────────────────────


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_product(
    payload: ProductCreate,
    company: CurrentCompany,
    service: ProductService = Depends(get_product_service),
) -> dict:
    product = await service.create(company, payload)
    return _serialize_detail(product)


@router.patch("/{product_id}", response_model=dict)
async def update_product(
    product_id: int,
    payload: ProductUpdate,
    company: CurrentCompany,
    session: DatabaseSession,
    service: ProductService = Depends(get_product_service),
) -> dict:
    product = await ProductRepository(session).get_owned(product_id, company.id)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found.")
    updated = await service.update(product, payload)
    with_refresh = await ProductRepository(session).get_owned(product_id, company.id)
    return _serialize_detail(with_refresh or updated)


@router.post("/{product_id}/media", response_model=dict)
async def replace_product_media(
    product_id: int,
    company: CurrentCompany,
    session: DatabaseSession,
    gallery_images: list[str] | None = None,
    videos: list[dict] | None = None,
    files: list[dict] | None = None,
    service: ProductService = Depends(get_product_service),
) -> dict:
    product = await ProductRepository(session).get_owned(product_id, company.id)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found.")
    updated = await service.replace_media_from_uploads(
        product,
        gallery_images=gallery_images,
        videos=videos,
        files=files,
    )
    return _serialize_detail(updated)


@router.delete("/{product_id}", response_model=Message)
async def delete_product(
    product_id: int,
    company: CurrentCompany,
    session: DatabaseSession,
) -> Message:
    product = await ProductRepository(session).get_owned(product_id, company.id)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found.")
    await ProductRepository(session).delete(product)
    return Message(message="Product deleted.")