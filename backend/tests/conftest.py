from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    """실제 서버를 띄우지 않고 앱에 바로 요청을 보내는 HTTP 클라이언트.

    DB는 DATABASE_URL 환경변수의 PostgreSQL을 사용한다.
    (로컬: docker compose의 db, CI: GitHub Actions의 postgres 서비스)
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
