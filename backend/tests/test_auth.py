from httpx import AsyncClient

from app.core.security import AUTH_COOKIE_NAME, create_access_token, decode_access_token


async def test_guest_login_sets_cookie_and_returns_user(client: AsyncClient) -> None:
    response = await client.post("/api/auth/guest", json={"nickname": "  케이크장인  "})

    assert response.status_code == 200
    body = response.json()
    assert body["provider"] == "guest"
    assert body["nickname"] == "케이크장인"
    assert body["bestScore"] == 0
    assert AUTH_COOKIE_NAME in response.cookies


async def test_same_nickname_can_be_used_twice(client: AsyncClient) -> None:
    first = await client.post("/api/auth/guest", json={"nickname": "같은닉네임"})
    second = await client.post("/api/auth/guest", json={"nickname": "같은닉네임"})

    assert first.status_code == second.status_code == 200
    assert first.json()["id"] != second.json()["id"]


async def test_invalid_nickname_is_rejected(client: AsyncClient) -> None:
    for nickname in ["a", "열세글자가넘는아주긴닉네임", "공백 있음", "특수!문자"]:
        response = await client.post("/api/auth/guest", json={"nickname": nickname})
        assert response.status_code == 422, nickname


async def test_me_returns_logged_in_user(client: AsyncClient) -> None:
    login = await client.post("/api/auth/guest", json={"nickname": "나야나"})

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
    await client.post("/api/auth/guest", json={"nickname": "로그아웃"})

    response = await client.post("/api/auth/logout")

    assert response.status_code == 204
    assert (await client.get("/api/users/me")).status_code == 401


def test_access_token_round_trip() -> None:
    token = create_access_token(user_id=42)
    assert decode_access_token(token) == 42


def test_tampered_token_is_rejected() -> None:
    token = create_access_token(user_id=42)
    assert decode_access_token(token[:-2] + "xx") is None
