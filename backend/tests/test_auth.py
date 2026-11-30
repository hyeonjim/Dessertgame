import re
import secrets

import pytest
from httpx import AsyncClient

from app.core.security import AUTH_COOKIE_NAME, create_access_token, decode_access_token
from app.services.random_nickname import Language, create_random_nickname
from tests.conftest import KakaoLogin


async def test_guest_login_sets_cookie_and_returns_user(client: AsyncClient) -> None:
    response = await client.post("/api/auth/guest", json={"language": "ko"})

    assert response.status_code == 200
    body = response.json()
    assert body["provider"] == "guest"
    assert re.fullmatch(r"[가-힣]+\d+", body["nickname"])
    assert body["bestScore"] == 0
    assert AUTH_COOKIE_NAME in response.cookies


async def test_guest_can_choose_nickname_at_login(client: AsyncClient) -> None:
    invalid = await client.post("/api/auth/guest", json={"nickname": "특수!문자"})
    nickname = secrets.token_hex(4)
    response = await client.post("/api/auth/guest", json={"nickname": f"  {nickname}  "})

    assert invalid.status_code == 422
    assert response.json()["nickname"] == nickname


@pytest.mark.parametrize("path", ["/api/auth/guest", "/api/auth/guest/token"])
async def test_guest_can_continue_with_existing_nickname(client: AsyncClient, path: str) -> None:
    nickname = f"a{secrets.token_hex(4)}"
    first = await client.post("/api/auth/guest", json={"nickname": nickname})
    await client.post("/api/auth/logout")

    refused = await client.post(path, json={"nickname": nickname.upper()})
    continued = await client.post(
        path, json={"nickname": nickname.upper(), "continueExisting": True}
    )

    assert refused.status_code == 409
    assert continued.status_code == 200
    user = continued.json().get("user", continued.json())
    assert user["id"] == first.json()["id"]
    assert user["nickname"] == nickname


async def test_kakao_user_nickname_cannot_be_continued_by_guest(
    client: AsyncClient, log_in_with_kakao: KakaoLogin
) -> None:
    nickname = secrets.token_hex(4)
    await log_in_with_kakao(nickname)
    client.cookies.clear()

    response = await client.post(
        "/api/auth/guest", json={"nickname": nickname, "continueExisting": True}
    )

    assert response.status_code == 403
    assert (await client.get("/api/users/me")).status_code == 401


async def test_random_nickname_is_suggested(client: AsyncClient) -> None:
    response = await client.get("/api/auth/guest/nickname?language=en")

    assert response.status_code == 200
    assert re.fullmatch(r"[a-zA-Z]+\d+", response.json()["nickname"])


@pytest.mark.parametrize("language", ["ko", "en"])
def test_random_nickname_follows_nickname_rule(language: Language) -> None:
    for _ in range(200):
        assert re.fullmatch(r"[가-힣a-zA-Z0-9]{2,12}", create_random_nickname(language))


async def test_me_returns_logged_in_user(client: AsyncClient) -> None:
    login = await client.post("/api/auth/guest", json={})

    response = await client.get("/api/users/me")

    assert response.status_code == 200
    assert response.json()["id"] == login.json()["id"]


async def test_me_without_cookie_is_rejected(client: AsyncClient) -> None:
    response = await client.get("/api/users/me")
    assert response.status_code == 401


async def test_me_with_invalid_token_is_rejected(client: AsyncClient) -> None:
    client.cookies.set(AUTH_COOKIE_NAME, "not-a-jwt")
    response = await client.get("/api/users/me")
    assert response.status_code == 401


async def test_logout_clears_cookie(client: AsyncClient) -> None:
    await client.post("/api/auth/guest", json={})

    response = await client.post("/api/auth/logout")

    assert response.status_code == 204
    assert (await client.get("/api/users/me")).status_code == 401


def test_access_token_round_trip() -> None:
    token = create_access_token(user_id=42)
    assert decode_access_token(token) == 42


def test_tampered_token_is_rejected() -> None:
    token = create_access_token(user_id=42)
    assert decode_access_token(token[:-2] + "xx") is None


async def test_guest_token_login_returns_token_without_cookie(client: AsyncClient) -> None:
    response = await client.post("/api/auth/guest/token", json={"language": "en"})

    assert response.status_code == 200
    body = response.json()
    assert body["user"]["provider"] == "guest"
    assert decode_access_token(body["accessToken"]) == body["user"]["id"]
    assert AUTH_COOKIE_NAME not in response.cookies


async def test_me_accepts_bearer_token(client: AsyncClient) -> None:
    login = await client.post("/api/auth/guest/token", json={})
    token = login.json()["accessToken"]

    response = await client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.json()["id"] == login.json()["user"]["id"]


async def test_me_rejects_invalid_bearer_token(client: AsyncClient) -> None:
    response = await client.get("/api/users/me", headers={"Authorization": "Bearer invalid"})

    assert response.status_code == 401


@pytest.mark.parametrize(
    ("origin", "allowed"),
    [
        ("https://html.itch.zone", True),
        ("https://html-classic.itch.zone", True),
        ("https://v6p9d9t4.ssl.hwcdn.net", True),
        ("https://assets.playinit.net", True),
        ("https://evil.assets.playinit.net", False),
        ("https://evil-itch.zone.example.com", False),
        ("http://html.itch.zone", False),
    ],
)
async def test_cors_allows_only_game_portal_origins(
    client: AsyncClient, origin: str, allowed: bool
) -> None:
    response = await client.options(
        "/api/users/me",
        headers={"Origin": origin, "Access-Control-Request-Method": "GET"},
    )

    assert (response.headers.get("access-control-allow-origin") == origin) is allowed
