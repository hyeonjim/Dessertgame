import secrets

import pytest
from httpx import AsyncClient

from app.api.routes.auth import KAKAO_STATE_COOKIE_NAME, KAKAO_STATE_COOKIE_PATH
from app.core.security import AUTH_COOKIE_NAME
from app.services.kakao_client import remove_surname
from tests.conftest import KakaoLogin


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("홍길동", "길동"),
        ("남궁민수", "민수"),
        ("김철", "김철"),
        ("케이크장인", "케이크장인"),
        ("Cake01", "Cake01"),
    ],
)
def test_remove_surname(name: str, expected: str) -> None:
    assert remove_surname(name) == expected


async def test_kakao_login_redirects_to_kakao_with_state(client: AsyncClient) -> None:
    response = await client.get("/api/auth/kakao/login")

    assert response.status_code == 307
    assert response.headers["location"].startswith("https://kauth.kakao.com/oauth/authorize?")
    assert KAKAO_STATE_COOKIE_NAME in response.cookies


async def test_kakao_callback_creates_user(
    client: AsyncClient, log_in_with_kakao: KakaoLogin
) -> None:
    nickname = secrets.token_hex(4)

    response = await log_in_with_kakao(nickname)

    assert response.status_code == 307
    assert response.headers["location"] == "/"
    assert AUTH_COOKIE_NAME in response.cookies
    me = (await client.get("/api/users/me")).json()
    assert me["provider"] == "kakao"
    assert me["nickname"] == nickname


async def test_taken_kakao_nickname_gets_number(
    client: AsyncClient, log_in_with_kakao: KakaoLogin
) -> None:
    nickname = f"{secrets.token_hex(4)}abcx"
    await log_in_with_kakao(nickname)
    client.cookies.clear()

    await log_in_with_kakao(nickname)

    me = (await client.get("/api/users/me")).json()
    assert me["nickname"] == f"{nickname[:11]}2"


async def test_kakao_login_again_keeps_changed_nickname(
    client: AsyncClient, log_in_with_kakao: KakaoLogin
) -> None:
    kakao_id = secrets.token_hex(8)
    nickname = secrets.token_hex(4)
    await log_in_with_kakao("길동", kakao_id)
    await client.patch("/api/users/me", json={"nickname": nickname})

    client.cookies.clear()
    await log_in_with_kakao("길동", kakao_id)

    me = (await client.get("/api/users/me")).json()
    assert me["nickname"] == nickname


async def test_kakao_callback_with_wrong_state_does_not_log_in(client: AsyncClient) -> None:
    client.cookies.set(KAKAO_STATE_COOKIE_NAME, "saved-state", path=KAKAO_STATE_COOKIE_PATH)

    response = await client.get("/api/auth/kakao/callback?code=abc&state=other-state")

    assert response.headers["location"] == "/"
    assert AUTH_COOKIE_NAME not in response.cookies
