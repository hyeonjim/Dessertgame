"""인증: 카카오 로그인, 비회원 로그인, 로그아웃.

- GET  /auth/kakao/login     카카오 인가 페이지로 이동
- GET  /auth/kakao/callback  카카오가 돌려보내는 주소. 로그인 후 로비(/)로 이동
- POST /auth/guest
- POST /auth/logout
- POST /auth/battle-ticket   대전 WebSocket 접속권 발급
"""

import secrets
from typing import Annotated

import httpx
from fastapi import APIRouter, Cookie, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import func, select

from app.api.deps import CurrentUser, DbSession
from app.core.config import get_settings
from app.core.security import (
    clear_auth_cookie,
    create_access_token,
    create_battle_ticket,
    set_auth_cookie,
)
from app.models import User
from app.schemas.battle import BattleTicketResponse
from app.schemas.user import GuestLoginRequest, UserResponse
from app.services import kakao_client
from app.services.random_nickname import create_random_nickname

router = APIRouter(prefix="/auth", tags=["auth"])

# 카카오 로그인 요청을 위조하지 못하게, 보낸 state를 쿠키에 두었다가 돌아올 때 비교한다.
KAKAO_STATE_COOKIE_NAME = "kakao_state"
KAKAO_STATE_COOKIE_PATH = "/api/auth/kakao"


@router.get("/kakao/login")
async def kakao_login() -> RedirectResponse:
    state = secrets.token_urlsafe(16)
    response = RedirectResponse(kakao_client.authorize_url(state))
    response.set_cookie(
        key=KAKAO_STATE_COOKIE_NAME,
        value=state,
        max_age=10 * 60,
        httponly=True,
        secure=get_settings().is_production,
        samesite="lax",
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
        user = User(provider="kakao", provider_id=profile.kakao_id, nickname=profile.nickname)
        db.add(user)
    user.last_login_at = func.now()
    await db.commit()

    set_auth_cookie(response, create_access_token(user.id))
    return response


@router.post("/guest", response_model=UserResponse, response_model_by_alias=True)
async def login_as_guest(body: GuestLoginRequest, db: DbSession, response: Response) -> User:
    """랜덤 닉네임으로 비회원 사용자를 만들고 인증 쿠키를 발급한다."""
    user = User(provider="guest", nickname=create_random_nickname(body.language))
    db.add(user)
    await db.commit()
    await db.refresh(user)
    set_auth_cookie(response, create_access_token(user.id))
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    clear_auth_cookie(response)


@router.post("/battle-ticket")
async def issue_battle_ticket(user: CurrentUser) -> BattleTicketResponse:
    """대전 WebSocket 접속권. 주소 뒤에 ?ticket= 으로 붙인다. (이유: battle_ws.py)"""
    return BattleTicketResponse(ticket=create_battle_ticket(user.id))
