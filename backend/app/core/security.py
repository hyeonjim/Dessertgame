from datetime import UTC, datetime, timedelta

import jwt
from fastapi import Response

from app.core.config import get_settings

AUTH_COOKIE_NAME = "access_token"

# 대전 WebSocket 접속권. 프론트(Vercel)와 백엔드(Render)의 도메인이 달라 WebSocket 요청에는
# 로그인 쿠키가 붙지 않으므로, 로그인한 사용자에게 잠깐만 쓰는 토큰을 따로 발급한다.
# aud(용도)가 달라서 접속권을 로그인 토큰으로 쓰거나 그 반대로 쓸 수 없다.
BATTLE_TICKET_AUDIENCE = "battle"
BATTLE_TICKET_EXPIRE_SECONDS = 30


def create_access_token(user_id: int) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(days=settings.jwt_expire_days),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> int | None:
    """토큰이 유효하면 사용자 ID를, 아니면 None을 돌려준다."""
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        return int(payload["sub"])
    except jwt.InvalidTokenError, KeyError, ValueError:
        return None


def create_battle_ticket(user_id: int) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "aud": BATTLE_TICKET_AUDIENCE,
        "iat": now,
        "exp": now + timedelta(seconds=BATTLE_TICKET_EXPIRE_SECONDS),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_battle_ticket(ticket: str) -> int | None:
    """접속권이 유효하면 사용자 ID를, 아니면 None을 돌려준다."""
    settings = get_settings()
    try:
        payload = jwt.decode(
            ticket,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
            audience=BATTLE_TICKET_AUDIENCE,
        )
        return int(payload["sub"])
    except jwt.InvalidTokenError, KeyError, ValueError:
        return None


def set_secure_cookie(
    response: Response, name: str, value: str, *, max_age_seconds: int, path: str
) -> None:
    """스크립트가 읽을 수 없고(HttpOnly), 운영에서는 HTTPS로만 오가는 쿠키를 심는다."""
    response.set_cookie(
        key=name,
        value=value,
        max_age=max_age_seconds,
        httponly=True,
        secure=get_settings().is_production,
        samesite="lax",
        path=path,
    )


def set_auth_cookie(response: Response, token: str) -> None:
    max_age_seconds = get_settings().jwt_expire_days * 24 * 60 * 60
    set_secure_cookie(response, AUTH_COOKIE_NAME, token, max_age_seconds=max_age_seconds, path="/")


def clear_auth_cookie(response: Response) -> None:
    response.delete_cookie(key=AUTH_COOKIE_NAME, path="/")
