"""Company business logic."""
from __future__ import annotations

from fastapi import HTTPException, status

from app.models.company import Company
from app.models.user import User
from app.repositories.company import CompanyRepository
from app.schemas.company import CompanyCreate, CompanyUpdate
from app.utils.helpers import slugify


class CompanyService:
    def __init__(self, repo: CompanyRepository) -> None:
        self.repo = repo

    async def _unique_slug(self, base: str) -> str:
        slug = slugify(base)
        candidate = slug
        counter = 1
        while await self.repo.get_by_slug(candidate) is not None:
            counter += 1
            candidate = f"{slug}-{counter}"
        return candidate

    async def create_for_user(self, user: User, payload: CompanyCreate) -> Company:
        if await self.repo.get_by_user_id(user.id) is not None:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "You already have a company profile."
            )
        if await self.repo.get_by(name=payload.name) is not None:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "A company with this name already exists."
            )
        company = Company(
            user_id=user.id,
            name=payload.name,
            slug=await self._unique_slug(payload.name),
            description=payload.description,
            website=payload.website,
            email=payload.email,
            phone=payload.phone,
            country=payload.country,
            city=payload.city,
            address=payload.address,
            booth_number=payload.booth_number,
            founded_year=payload.founded_year,
            social_links=payload.social_links or {},
        )
        return await self.repo.create(company)

    async def update(self, company: Company, payload: CompanyUpdate) -> Company:
        data = payload.model_dump(exclude_unset=True)
        if "name" in data and data["name"] != company.name:
            other = await self.repo.get_by(name=data["name"])
            if other is not None and other.id != company.id:
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    "A company with this name already exists.",
                )
            company.name = data["name"]
            company.slug = await self._unique_slug(data["name"])
            del data["name"]
        if "social_links" in data:
            company.social_links = data["social_links"] or {}
            del data["social_links"]

        for key, value in data.items():
            if key == "name":
                continue
            setattr(company, key, value)
        await self.repo.session.commit()
        await self.repo.session.refresh(company)
        return company