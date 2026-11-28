"""인증: 비회원 로그인, 로그아웃. (카카오 로그인은 다음 작업에서 추가)

- POST /auth/guest
- POST /auth/logout
"""

from fastapi import APIRouter, Response, status

from app.api.deps import DbSession
from app.core.security import clear_auth_cookie, create_access_token, set_auth_cookie
from app.models import User
from app.schemas.user import GuestLoginRequest, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/guest", response_model=UserResponse, response_model_by_alias=True)
async def login_as_guest(body: GuestLoginRequest, db: DbSession, response: Response) -> User:
    """닉네임으로 비회원 사용자를 만들고 인증 쿠키를 발급한다."""
    user = User(provider="guest", nickname=body.nickname)
    db.add(user)
    await db.commit()
    await db.refresh(user)
    set_auth_cookie(response, create_access_token(user.id))
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    clear_auth_cookie(response)
