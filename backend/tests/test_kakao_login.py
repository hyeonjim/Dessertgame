import secrets

import pytest
from httpx import AsyncClient

from app.api.routes.auth import KAKAO_STATE_COOKIE_NAME
from app.core.security import AUTH_COOKIE_NAME
from app.services import kakao_client
from app.services.kakao_client import KakaoProfile, remove_surname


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
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    kakao_id = secrets.token_hex(8)

    async def fake_fetch_profile(code: str) -> KakaoProfile:
        return KakaoProfile(kakao_id, "길동")

    monkeypatch.setattr(kakao_client, "fetch_profile", fake_fetch_profile)
    client.cookies.set(KAKAO_STATE_COOKIE_NAME, "same-state", path="/api/auth/kakao")

    response = await client.get("/api/auth/kakao/callback?code=abc&state=same-state")

    assert response.status_code == 307
    assert response.headers["location"] == "/"
    assert AUTH_COOKIE_NAME in response.cookies
    me = (await client.get("/api/users/me")).json()
    assert me["provider"] == "kakao"
    assert me["nickname"] == "길동"


async def test_kakao_login_again_keeps_changed_nickname(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    kakao_id = secrets.token_hex(8)

    async def fake_fetch_profile(code: str) -> KakaoProfile:
        return KakaoProfile(kakao_id, "길동")

    monkeypatch.setattr(kakao_client, "fetch_profile", fake_fetch_profile)
    client.cookies.set(KAKAO_STATE_COOKIE_NAME, "same-state", path="/api/auth/kakao")
    await client.get("/api/auth/kakao/callback?code=abc&state=same-state")
    await client.patch("/api/users/me", json={"nickname": "바꾼닉네임"})

    client.cookies.clear()
    client.cookies.set(KAKAO_STATE_COOKIE_NAME, "same-state", path="/api/auth/kakao")
    await client.get("/api/auth/kakao/callback?code=abc&state=same-state")

    me = (await client.get("/api/users/me")).json()
    assert me["nickname"] == "바꾼닉네임"


async def test_kakao_callback_with_wrong_state_does_not_log_in(client: AsyncClient) -> None:
    client.cookies.set(KAKAO_STATE_COOKIE_NAME, "saved-state", path="/api/auth/kakao")

    response = await client.get("/api/auth/kakao/callback?code=abc&state=other-state")

    assert response.headers["location"] == "/"
    assert AUTH_COOKIE_NAME not in response.cookies
