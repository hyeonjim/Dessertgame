from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import AUTH_COOKIE_NAME, decode_access_token
from app.models import User

DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_optional_user(
    db: DbSession,
    access_token: Annotated[str | None, Cookie(alias=AUTH_COOKIE_NAME)] = None,
) -> User | None:
    """인증 쿠키의 JWT를 검증해 로그인한 사용자를 돌려준다. 로그인하지 않았으면 None"""
    user_id = decode_access_token(access_token) if access_token else None
    return await db.get(User, user_id) if user_id is not None else None


async def get_current_user(user: Annotated[User | None, Depends(get_optional_user)]) -> User:
    """로그인한 사용자를 돌려준다. 로그인하지 않았으면 401"""
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="로그인이 필요합니다.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
OptionalUser = Annotated[User | None, Depends(get_optional_user)]
