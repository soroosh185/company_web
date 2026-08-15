"""User / token repository."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import PasswordResetToken, RefreshToken, User
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(User, session)

    async def get_by_email(self, email: str) -> User | None:
        return await self.get_by(email=email)

    async def create_user(self, email: str, hashed_password: str, full_name: str | None) -> User:
        return await self.create(
            User(email=email, hashed_password=hashed_password, full_name=full_name)
        )


class RefreshTokenRepository(BaseRepository[RefreshToken]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(RefreshToken, session)

    async def create_token(
        self,
        user_id: int,
        jti: str,
        token_hash: str,
        expires_at: datetime,
        user_agent: str | None,
        ip_address: str | None,
    ) -> RefreshToken:
        return await self.create(
            RefreshToken(
                user_id=user_id,
                jti=jti,
                token_hash=token_hash,
                expires_at=expires_at,
                user_agent=user_agent,
                ip_address=ip_address,
            )
        )

    async def get_by_jti(self, jti: str) -> RefreshToken | None:
        return await self.get_by(jti=jti)

    async def revoke(self, token: RefreshToken) -> None:
        token.revoked = True
        await self.session.commit()

    async def revoke_all_for_user(self, user_id: int) -> None:
        await self.session.execute(
            delete(RefreshToken).where(
                RefreshToken.user_id == user_id, RefreshToken.revoked.is_(False)
            )
        )
        await self.session.commit()

    async def cleanup_expired(self) -> int:
        cutoff = datetime.now(timezone.utc) - timedelta(days=30)
        result = await self.session.execute(
            delete(RefreshToken).where(RefreshToken.expires_at < cutoff)
        )
        await self.session.commit()
        return result.rowcount or 0


class PasswordResetRepository(BaseRepository[PasswordResetToken]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(PasswordResetToken, session)

    async def create_token(
        self, user_id: int, token_hash: str, expires_at: datetime
    ) -> PasswordResetToken:
        return await self.create(
            PasswordResetToken(user_id=user_id, token_hash=token_hash, expires_at=expires_at)
        )

    async def get_valid(self, token_hash: str) -> PasswordResetToken | None:
        stmt = select(PasswordResetToken).where(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.used.is_(False),
            PasswordResetToken.expires_at > datetime.now(timezone.utc),
        )
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def mark_used(self, token: PasswordResetToken) -> None:
        token.used = True
        await self.session.commit()

    async def invalidate_for_user(self, user_id: int) -> None:
        await self.session.execute(
            delete(PasswordResetToken).where(PasswordResetToken.user_id == user_id)
        )
        await self.session.commit()