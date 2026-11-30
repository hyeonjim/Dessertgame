import secrets
from collections.abc import AsyncIterator
from typing import Protocol

import pytest
from httpx import ASGITransport, AsyncClient, Response

from app.api.routes.auth import KAKAO_STATE_COOKIE_NAME, KAKAO_STATE_COOKIE_PATH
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
    async with AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client


class KakaoLogin(Protocol):
    async def __call__(self, nickname: str, kakao_id: str | None = None) -> Response: ...


@pytest.fixture
def log_in_with_kakao(client: AsyncClient, monkeypatch: pytest.MonkeyPatch) -> KakaoLogin:
    """카카오 서버 대신 가짜 프로필로 로그인한다. kakao_id를 정하지 않으면 새 회원이 된다."""

    async def log_in(nickname: str, kakao_id: str | None = None) -> Response:
        async def fake_fetch_profile(code: str) -> KakaoProfile:
            return KakaoProfile(kakao_id or secrets.token_hex(8), nickname)

        monkeypatch.setattr(kakao_client, "fetch_profile", fake_fetch_profile)
        client.cookies.set(KAKAO_STATE_COOKIE_NAME, "same-state", path=KAKAO_STATE_COOKIE_PATH)
        return await client.get("/api/auth/kakao/callback?code=abc&state=same-state")

    return log_in
