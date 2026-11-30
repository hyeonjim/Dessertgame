"""사용자 정보.

- GET   /users/me   내 정보 (멀티플레이 승패 포함)
- PATCH /users/me   닉네임 변경
- DELETE /users/me  탈퇴
"""

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, DbSession
from app.core.security import clear_auth_cookie
from app.models import User
from app.schemas.user import NicknameUpdateRequest, UserResponse

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
async def read_me(user: CurrentUser) -> User:
    return user


@router.patch("/me", response_model=UserResponse)
async def update_me(body: NicknameUpdateRequest, user: CurrentUser, db: DbSession) -> User:
    user.nickname = body.nickname
    try:
        await db.commit()
    except IntegrityError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="이미 사용 중인 닉네임입니다."
        ) from error
    return user


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_me(user: CurrentUser, db: DbSession, response: Response) -> None:
    """탈퇴. 게임 기록·대전 결과·게시글은 DB의 ON DELETE CASCADE 로 함께 지워진다."""
    await db.delete(user)
    await db.commit()
    clear_auth_cookie(response)
