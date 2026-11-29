"""사용자 정보.

- GET   /users/me   내 정보 (멀티플레이 승패 포함)
- PATCH /users/me   닉네임 변경 (카카오 회원만. 비회원은 403)
"""

from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUser, DbSession
from app.models import User
from app.schemas.user import NicknameUpdateRequest, UserResponse

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserResponse, response_model_by_alias=True)
async def read_me(user: CurrentUser) -> User:
    return user


@router.patch("/me", response_model=UserResponse, response_model_by_alias=True)
async def update_me(body: NicknameUpdateRequest, user: CurrentUser, db: DbSession) -> User:
    if user.provider == "guest":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="비회원은 닉네임을 바꿀 수 없습니다."
        )
    user.nickname = body.nickname
    await db.commit()
    return user
