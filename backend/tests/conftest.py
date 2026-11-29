import secrets
from collections.abc import AsyncIterator, Awaitable, Callable

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.routes.auth import KAKAO_STATE_COOKIE_NAME
from app.main import app
from app.services import kakao_client
from app.services.kakao_client import KakaoProfile


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    """실제 서버를 띄우지 않고 앱에 바로 요청을 보내는 HTTP 클라이언트.

    DB는 DATABASE_URL 환경변수의 PostgreSQL을 사용한다.
    (로컬: docker compose의 db, CI: GitHub Actions의 postgres 서비스)
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
def log_in_with_kakao(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> Callable[[str], Awaitable[None]]:
    """카카오 서버 대신 가짜 프로필로 새 카카오 회원을 만들어 로그인한다."""

    async def log_in(nickname: str) -> None:
        async def fake_fetch_profile(code: str) -> KakaoProfile:
            return KakaoProfile(secrets.token_hex(8), nickname)

        monkeypatch.setattr(kakao_client, "fetch_profile", fake_fetch_profile)
        client.cookies.set(KAKAO_STATE_COOKIE_NAME, "same-state", path="/api/auth/kakao")
        await client.get("/api/auth/kakao/callback?code=abc&state=same-state")

    return log_in
