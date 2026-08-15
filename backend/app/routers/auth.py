"""Authentication endpoints (register / login / refresh / password)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Request, status

from app.core.config import settings
from app.database.session import get_db
from app.dependencies.auth import CurrentUser, DatabaseSession
from app.repositories.company import CompanyRepository
from app.repositories.user import (
    PasswordResetRepository,
    RefreshTokenRepository,
    UserRepository,
)
from app.schemas.auth import (
    AccessTokenResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenPair,
    UserResponse,
)
from app.schemas.common import Message
from app.services.auth import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def _service(session: DatabaseSession) -> AuthService:
    return AuthService(
        users=UserRepository(session),
        refresh_tokens=RefreshTokenRepository(session),
        resets=PasswordResetRepository(session),
    )


@router.post("/register", response_model=TokenPair, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, session: DatabaseSession) -> TokenPair:
    _, tokens = await _service(session).register(payload)
    return tokens


@router.post("/login", response_model=TokenPair)
async def login(payload: LoginRequest, request: Request, session: DatabaseSession) -> TokenPair:
    _, tokens = await _service(session).login(payload, request)
    return tokens


@router.post("/refresh", response_model=TokenPair)
async def refresh(payload: RefreshRequest, session: DatabaseSession) -> TokenPair:
    return await _service(session).refresh(payload.refresh_token)


@router.post("/logout", response_model=Message)
async def logout(payload: RefreshRequest, session: DatabaseSession) -> Message:
    await _service(session).logout(payload.refresh_token)
    return Message(message="Logged out successfully.")


@router.get("/me", response_model=UserResponse)
async def me(user: CurrentUser, session: DatabaseSession) -> UserResponse:
    company = await CompanyRepository(session).get_by_user_id(user.id)
    response = UserResponse.model_validate(user)
    response.has_company = company is not None
    return response


@router.post("/forgot-password", response_model=dict)
async def forgot_password(
    payload: ForgotPasswordRequest, session: DatabaseSession
) -> dict:
    raw = await _service(session).request_password_reset(payload.email)
    return {
        "message": "If that email exists, a reset link has been sent.",
        "dev_token": raw if settings.app_env != "production" else None,
    }


@router.post("/reset-password", response_model=Message)
async def reset_password(
    payload: ResetPasswordRequest, session: DatabaseSession
) -> Message:
    await _service(session).reset_password(payload.token, payload.new_password)
    return Message(message="Password updated successfully. Please log in again.")


@router.post("/change-password", response_model=Message)
async def change_password(
    payload: ChangePasswordRequest, user: CurrentUser, session: DatabaseSession
) -> Message:
    await _service(session).change_password(user, payload.current_password, payload.new_password)
    return Message(message="Password changed successfully.")