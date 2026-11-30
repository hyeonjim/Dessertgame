"""인증: 카카오 로그인, 비회원 로그인, 로그아웃.

- GET  /auth/kakao/login     카카오 인가 페이지로 이동
- GET  /auth/kakao/callback  카카오가 돌려보내는 주소. 로그인 후 로비(/)로 이동
- GET  /auth/guest/nickname  비회원 입력 칸에 미리 채울 랜덤 닉네임
- POST /auth/guest          비회원 로그인 (이전 기록 이어하기 포함)
- POST /auth/guest/token     itch.io 빌드용 비회원 로그인 (쿠키 대신 토큰 반환)
- POST /auth/logout
- POST /auth/battle-ticket   대전 WebSocket 접속권 발급
"""

import secrets
from typing import Annotated

import httpx
from fastapi import APIRouter, Cookie, HTTPException, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, DbSession
from app.core.security import (
    clear_auth_cookie,
    create_access_token,
    create_battle_ticket,
    set_auth_cookie,
    set_secure_cookie,
)
from app.models import User
from app.schemas.battle import BattleTicketResponse
from app.schemas.user import (
    GuestLoginRequest,
    GuestTokenResponse,
    RandomNicknameResponse,
    UserResponse,
)
from app.services import kakao_client
from app.services.nickname import find_user_by_nickname, make_unique_nickname
from app.services.random_nickname import Language, create_random_nickname

router = APIRouter(prefix="/auth", tags=["auth"])

# 카카오 로그인 요청을 위조하지 못하게, 보낸 state를 쿠키에 두었다가 돌아올 때 비교한다.
KAKAO_STATE_COOKIE_NAME = "kakao_state"
KAKAO_STATE_COOKIE_PATH = "/api/auth/kakao"


@router.get("/kakao/login")
async def kakao_login() -> RedirectResponse:
    state = secrets.token_urlsafe(16)
    response = RedirectResponse(kakao_client.authorize_url(state))
    set_secure_cookie(
        response,
        KAKAO_STATE_COOKIE_NAME,
        state,
        max_age_seconds=10 * 60,
        path=KAKAO_STATE_COOKIE_PATH,
    )
    return response


@router.get("/kakao/callback")
async def kakao_callback(
    db: DbSession,
    code: str | None = None,
    state: str | None = None,
    saved_state: Annotated[str | None, Cookie(alias=KAKAO_STATE_COOKIE_NAME)] = None,
) -> RedirectResponse:
    """로그인에 실패하거나 사용자가 취소해도 로비로 돌려보낸다. (로그인되지 않은 상태로)"""
    response = RedirectResponse("/")
    response.delete_cookie(key=KAKAO_STATE_COOKIE_NAME, path=KAKAO_STATE_COOKIE_PATH)
    if not code or not state or state != saved_state:
        return response
    try:
        profile = await kakao_client.fetch_profile(code)
    except httpx.HTTPError:
        return response

    user = await db.scalar(
        select(User).where(User.provider == "kakao", User.provider_id == profile.kakao_id)
    )
    # 카카오 닉네임은 처음 가입할 때만 쓴다. 이후에는 사용자가 바꾼 닉네임을 유지한다.
    if user is None:
        nickname = await make_unique_nickname(db, profile.nickname)
        user = User(provider="kakao", provider_id=profile.kakao_id, nickname=nickname)
        db.add(user)
    user.last_login_at = func.now()
    await db.commit()

    set_auth_cookie(response, create_access_token(user.id))
    return response


@router.get("/guest/nickname")
async def suggest_guest_nickname(
    db: DbSession, language: Language = "ko"
) -> RandomNicknameResponse:
    nickname = await make_unique_nickname(db, create_random_nickname(language))
    return RandomNicknameResponse(nickname=nickname)


async def get_or_create_guest(body: GuestLoginRequest, db: DbSession) -> User:
    """비회원 사용자를 만들거나, 이미 있는 비회원의 기록을 이어서 쓴다.

    - 409: 이미 있는 비회원의 닉네임 (continue_existing으로 이어서 쓸 수 있다)
    - 403: 카카오 회원이나 관리자의 닉네임 (이어서 쓸 수 없다)
    """
    nickname = body.nickname or await make_unique_nickname(
        db, create_random_nickname(body.language)
    )
    existing_nickname_error = HTTPException(
        status_code=status.HTTP_409_CONFLICT, detail="이미 있는 비회원의 닉네임입니다."
    )
    user = await find_user_by_nickname(db, nickname)
    if user is None:
        user = User(provider="guest", nickname=nickname)
        db.add(user)
    elif user.provider != "guest" or user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="이미 사용 중인 닉네임입니다."
        )
    elif not body.continue_existing:
        raise existing_nickname_error
    user.last_login_at = func.now()
    try:
        await db.commit()
    except IntegrityError as error:
        # 확인한 직후에 다른 사람이 같은 닉네임을 만들었다.
        raise existing_nickname_error from error
    await db.refresh(user)
    return user


@router.post("/guest", response_model=UserResponse)
async def login_as_guest(body: GuestLoginRequest, db: DbSession, response: Response) -> User:
    user = await get_or_create_guest(body, db)
    set_auth_cookie(response, create_access_token(user.id))
    return user


@router.post("/guest/token", response_model=GuestTokenResponse)
async def login_as_guest_with_token(body: GuestLoginRequest, db: DbSession) -> GuestTokenResponse:
    """itch.io 빌드 전용. 다른 도메인의 iframe에서는 쿠키를 쓸 수 없어 토큰을 본문으로 준다.
    프론트엔드가 이 토큰을 Authorization: Bearer 헤더로 보낸다. (deps.get_optional_user)"""
    user = await get_or_create_guest(body, db)
    return GuestTokenResponse(
        access_token=create_access_token(user.id), user=UserResponse.model_validate(user)
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    clear_auth_cookie(response)


@router.post("/battle-ticket")
async def issue_battle_ticket(user: CurrentUser) -> BattleTicketResponse:
    """대전 WebSocket 접속권. 주소 뒤에 ?ticket= 으로 붙인다. (이유: battle_ws.py)"""
    return BattleTicketResponse(ticket=create_battle_ticket(user.id))
