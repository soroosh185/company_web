"""Auth-related schemas: register / login / tokens / password reset."""
from __future__ import annotations

import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

PASSWORD_RE = re.compile(r"^(?=.*\d).{8,128}$")


def validate_password(value: str) -> str:
    if not PASSWORD_RE.match(value):
        raise ValueError(
            "Password must be at least 8 characters and contain at least one digit."
        )
    return value


class UserBase(BaseModel):
    email: EmailStr
    full_name: str | None = Field(None, max_length=150)


class RegisterRequest(UserBase):
    password: str = Field(min_length=8, max_length=128)

    _password_check = field_validator("password")(validate_password)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class AccessTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class RefreshRequest(BaseModel):
    refresh_token: str


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    is_active: bool
    created_at: datetime
    has_company: bool = False


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)

    _password_check = field_validator("new_password")(validate_password)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)

    _password_check = field_validator("new_password")(validate_password)