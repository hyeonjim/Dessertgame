import secrets

from httpx import AsyncClient

from tests.conftest import KakaoLogin


async def test_nickname_can_be_changed(client: AsyncClient, log_in_with_kakao: KakaoLogin) -> None:
    await log_in_with_kakao("바꾸기전")
    nickname = secrets.token_hex(4)

    response = await client.patch("/api/users/me", json={"nickname": f"  {nickname}  "})

    assert response.status_code == 200
    assert response.json()["nickname"] == nickname
    assert (await client.get("/api/users/me")).json()["nickname"] == nickname


async def test_invalid_nickname_change_is_rejected(
    client: AsyncClient, log_in_with_kakao: KakaoLogin
) -> None:
    nickname = secrets.token_hex(4)
    await log_in_with_kakao(nickname)

    response = await client.patch("/api/users/me", json={"nickname": "특수!문자"})

    assert response.status_code == 422
    assert (await client.get("/api/users/me")).json()["nickname"] == nickname


async def test_guest_can_change_nickname(client: AsyncClient) -> None:
    await client.post("/api/auth/guest", json={})
    nickname = secrets.token_hex(4)

    response = await client.patch("/api/users/me", json={"nickname": nickname})

    assert response.status_code == 200
    assert (await client.get("/api/users/me")).json()["nickname"] == nickname


async def test_nickname_of_another_user_is_rejected(client: AsyncClient) -> None:
    nickname = f"a{secrets.token_hex(4)}"
    await client.post("/api/auth/guest", json={"nickname": nickname})
    await client.post("/api/auth/guest", json={})

    response = await client.patch("/api/users/me", json={"nickname": nickname.upper()})

    assert response.status_code == 409


async def test_own_nickname_case_can_be_changed(client: AsyncClient) -> None:
    nickname = f"a{secrets.token_hex(4)}"
    await client.post("/api/auth/guest", json={"nickname": nickname})

    response = await client.patch("/api/users/me", json={"nickname": nickname.upper()})

    assert response.status_code == 200


async def test_account_can_be_deleted(client: AsyncClient) -> None:
    await client.post("/api/auth/guest", json={})
    await client.post("/api/games")
    access_cookies = dict(client.cookies)

    response = await client.delete("/api/users/me")

    assert response.status_code == 204
    assert (await client.get("/api/users/me")).status_code == 401
    # 예전 쿠키를 다시 써도 지운 계정으로는 로그인되지 않는다.
    client.cookies.update(access_cookies)
    assert (await client.get("/api/users/me")).status_code == 401


async def test_account_deletion_requires_login(client: AsyncClient) -> None:
    response = await client.delete("/api/users/me")

    assert response.status_code == 401


async def test_nickname_change_requires_login(client: AsyncClient) -> None:
    response = await client.patch("/api/users/me", json={"nickname": "로그인안함"})

    assert response.status_code == 401
