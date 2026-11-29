from collections.abc import Awaitable, Callable

from httpx import AsyncClient


async def test_nickname_can_be_changed(
    client: AsyncClient, log_in_with_kakao: Callable[[str], Awaitable[None]]
) -> None:
    await log_in_with_kakao("바꾸기전")

    response = await client.patch("/api/users/me", json={"nickname": "  바꾼뒤  "})

    assert response.status_code == 200
    assert response.json()["nickname"] == "바꾼뒤"
    assert (await client.get("/api/users/me")).json()["nickname"] == "바꾼뒤"


async def test_invalid_nickname_change_is_rejected(
    client: AsyncClient, log_in_with_kakao: Callable[[str], Awaitable[None]]
) -> None:
    await log_in_with_kakao("그대로")

    response = await client.patch("/api/users/me", json={"nickname": "특수!문자"})

    assert response.status_code == 422
    assert (await client.get("/api/users/me")).json()["nickname"] == "그대로"


async def test_guest_cannot_change_nickname(client: AsyncClient) -> None:
    nickname = (await client.post("/api/auth/guest", json={})).json()["nickname"]

    response = await client.patch("/api/users/me", json={"nickname": "바꾸고싶어"})

    assert response.status_code == 403
    assert (await client.get("/api/users/me")).json()["nickname"] == nickname


async def test_nickname_change_requires_login(client: AsyncClient) -> None:
    response = await client.patch("/api/users/me", json={"nickname": "로그인안함"})

    assert response.status_code == 401
