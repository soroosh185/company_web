"""Authentication business logic: register, login, refresh, reset."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request, status

from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.repositories.user import (
    PasswordResetRepository,
    RefreshTokenRepository,
    UserRepository,
)
from app.schemas.auth import LoginRequest, RegisterRequest, TokenPair
from app.services.mailer import send_email


class AuthService:
    def __init__(
        self,
        users: UserRepository,
        refresh_tokens: RefreshTokenRepository,
        resets: PasswordResetRepository,
    ) -> None:
        self.users = users
        self.refresh_tokens = refresh_tokens
        self.resets = resets

    # ─── Registration ──────────────────────────────────────────
    async def register(self, payload: RegisterRequest) -> tuple[User, TokenPair]:
        existing = await self.users.get_by_email(payload.email.lower())
        if existing:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Email is already registered."
            )
        user = await self.users.create_user(
            email=payload.email.lower(),
            hashed_password=hash_password(payload.password),
            full_name=payload.full_name,
        )
        tokens = await self._issue_tokens(user, ua="", ip="")
        return user, tokens

    # ─── Login / Logout ────────────────────────────────────────
    async def login(
        self, payload: LoginRequest, request: Request
    ) -> tuple[User, TokenPair]:
        user = await self.users.get_by_email(payload.email.lower())
        if not user or not user.is_active or not verify_password(
            payload.password, user.hashed_password
        ):
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED, "Invalid email or password."
            )
        ua = request.headers.get("user-agent")
        ip = request.client.host if request.client else None
        tokens = await self._issue_tokens(user, ua=ua, ip=ip)
        return user, tokens

    async def logout(self, refresh_token: str) -> None:
        try:
            payload = decode_token(refresh_token)
        except Exception:
            return None
        if payload.get("type") != "refresh":
            return None
        stored = await self.refresh_tokens.get_by_jti(payload["jti"])
        if stored and not stored.revoked:
            await self.refresh_tokens.revoke(stored)
        return None

    async def logout_all(self, user_id: int) -> None:
        await self.refresh_tokens.revoke_all_for_user(user_id)
# ─── Token refresh ─────────────────────────────────────────
    async def refresh(self, refresh_token: str) -> TokenPair:
        try:
            payload = decode_token(refresh_token)
        except Exception as exc:
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                "Invalid or expired refresh token.",
            ) from exc
        if payload.get("type") != "refresh":
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token type.")

        jti = payload["jti"]
        stored = await self.refresh_tokens.get_by_jti(jti)
        if stored is None or stored.revoked:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Refresh token revoked.")
        if stored.expires_at < datetime.now(timezone.utc):
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Refresh token expired.")

        user = await self.users.get(int(payload["sub"]))
        if not user or not user.is_active:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not active.")

        # Rotate: revoke the used token, issue a fresh pair.
        await self.refresh_tokens.revoke(stored)
        return await self._issue_tokens(user, ua=stored.user_agent, ip=stored.ip_address)

    # ─── Password reset ────────────────────────────────────────
    async def request_password_reset(self, email: str) -> str | None:
        """Create a reset token. Returns the raw token (dev) or None."""
        user = await self.users.get_by_email(email.lower())
        if user is None:
            return None  # never leak account existence
        raw, token_hash = generate_opaque_token()
        await self.resets.invalidate_for_user(user.id)
        await self.resets.create_token(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
        )
        reset_url = f"/reset-password.html?token={raw}"
        await send_email(
            user.email,
            "Reset your password",
            (
                f"<p>Hi {user.full_name or 'there'},</p>"
                f"<p>Reset your password: "
                f"<a href='{reset_url}'>{reset_url}</a></p>"
                "<p>This link expires in 24 hours.</p>"
            ),
        )
        return raw

    async def reset_password(self, raw_token: str, new_password: str) -> None:
        token = await self.resets.get_valid(hash_opaque_token(raw_token))
        if token is None:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Invalid or expired token."
            )
        user = await self.users.get(token.user_id)
        if user is None:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Invalid or expired token."
            )
        user.hashed_password = hash_password(new_password)
        await self.users.session.commit()
        await self.resets.mark_used(token)
        await self.refresh_tokens.revoke_all_for_user(user.id)

    async def change_password(
        self, user: User, current: str, new_password: str
    ) -> None:
        if not verify_password(current, user.hashed_password):
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Current password is incorrect."
            )
        user.hashed_password = hash_password(new_password)
        await self.users.session.commit()
        await self.refresh_tokens.revoke_all_for_user(user.id)

    # ─── Internals ─────────────────────────────────────────────
    async def _issue_tokens(
        self, user: User, ua: str | None, ip: str | None
    ) -> TokenPair:
        access, _, _ = create_access_token(user.id)
        refresh, jti, expires_at = create_refresh_token(user.id)
        await self.refresh_tokens.create_token(
            user_id=user.id,
            jti=jti,
            token_hash=hash_opaque_token(refresh),
            expires_at=expires_at,
            user_agent=(ua or "")[:255],
            ip_address=ip,
        )
        return TokenPair(
            access_token=access,
            refresh_token=refresh,
            expires_in=settings.access_token_expire_seconds,
        )