"""닉네임 중복 확인. 대소문자만 다른 닉네임은 같은 닉네임으로 본다."""

from itertools import count

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import User

MAX_LENGTH = 12


async def find_user_by_nickname(db: AsyncSession, nickname: str) -> User | None:
    return await db.scalar(select(User).where(func.lower(User.nickname) == func.lower(nickname)))


async def make_unique_nickname(db: AsyncSession, nickname: str) -> str:
    """이미 쓰는 닉네임이면 뒤에 숫자를 붙인다. (딸기 → 딸기2)"""
    unique_nickname = nickname
    for number in count(2):
        if await find_user_by_nickname(db, unique_nickname) is None:
            break
        suffix = str(number)
        unique_nickname = nickname[: MAX_LENGTH - len(suffix)] + suffix
    return unique_nickname
