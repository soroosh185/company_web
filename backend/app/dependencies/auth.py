"""Reusable FastAPI dependencies (clean Annotated-style)."""
from __future__ import annotations

from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jwt import InvalidTokenError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_token
from app.database.session import get_db
from app.models.company import Company
from app.models.user import User
from app.repositories.company import CompanyRepository
from app.repositories.product import ProductRepository
from app.repositories.user import UserRepository
from app.services.company import CompanyService
from app.services.product import ProductService

DatabaseSession = Annotated[AsyncSession, Depends(get_db)]

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


async def get_current_user(
    session: DatabaseSession,
    token: Annotated[str | None, Depends(oauth2_scheme)],
) -> User:
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(token)
    except InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type."
        )
    user = await UserRepository(session).get(int(payload["sub"]))
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User not active."
        )
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


async def get_current_company(user: CurrentUser, session: DatabaseSession) -> Company:
    company = await CompanyRepository(session).get_by_user_id(user.id)
    if company is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="You have not created a company profile yet.",
        )
    return company


CurrentCompany = Annotated[Company, Depends(get_current_company)]


def get_company_service(session: DatabaseSession) -> CompanyService:
    return CompanyService(CompanyRepository(session))


def get_product_service(session: DatabaseSession) -> ProductService:
    return ProductService(ProductRepository(session), CompanyRepository(session))