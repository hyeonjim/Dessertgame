import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.api.deps import CurrentUser
from app.core.security import AUTH_COOKIE_NAME, create_access_token, decode_access_token

# 인증이 필요한 실제 라우트는 3단계에서 생긴다. 그 전까지는 시험용 앱으로 의존성을 검증한다.
probe = FastAPI()


@probe.get("/me")
async def me(user: CurrentUser) -> dict[str, int]:
    return {"id": user.id}


@pytest.fixture
async def probe_client():
    async with AsyncClient(transport=ASGITransport(app=probe), base_url="http://test") as ac:
        yield ac


async def test_request_without_cookie_is_rejected(probe_client: AsyncClient) -> None:
    response = await probe_client.get("/me")
    assert response.status_code == 401


async def test_request_with_invalid_token_is_rejected(probe_client: AsyncClient) -> None:
    probe_client.cookies.set(AUTH_COOKIE_NAME, "not-a-jwt")
    response = await probe_client.get("/me")
    assert response.status_code == 401


def test_access_token_round_trip() -> None:
    token = create_access_token(user_id=42)
    assert decode_access_token(token) == 42


def test_tampered_token_is_rejected() -> None:
    token = create_access_token(user_id=42)
    assert decode_access_token(token[:-2] + "xx") is None
