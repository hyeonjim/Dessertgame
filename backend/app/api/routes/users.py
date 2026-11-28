"""사용자 정보. (개발 3단계에서 구현)

- GET /users/me
"""

from fastapi import APIRouter

router = APIRouter(prefix="/users", tags=["users"])
