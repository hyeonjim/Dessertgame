from typing import Annotated

from fastapi import Cookie, Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import AUTH_COOKIE_NAME, decode_access_token
from app.models import User

DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_optional_user(
    db: DbSession,
    access_token: Annotated[str | None, Cookie(alias=AUTH_COOKIE_NAME)] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> User | None:
    """JWT를 검증해 로그인한 사용자를 돌려준다. 로그인하지 않았으면 None

    웹 사이트는 인증 쿠키를, itch.io 빌드는 Authorization: Bearer 헤더를 쓴다.
    (itch.io는 다른 도메인의 iframe이라 쿠키가 서드파티 쿠키로 막힌다.)
    """
    token = access_token or _bearer_token(authorization)
    user_id = decode_access_token(token) if token else None
    return await db.get(User, user_id) if user_id is not None else None


def _bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    scheme, _, token = authorization.partition(" ")
    return token if scheme.lower() == "bearer" and token else None


async def get_current_user(user: Annotated[User | None, Depends(get_optional_user)]) -> User:
    """로그인한 사용자를 돌려준다. 로그인하지 않았으면 401"""
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="로그인이 필요합니다.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
OptionalUser = Annotated[User | None, Depends(get_optional_user)]
