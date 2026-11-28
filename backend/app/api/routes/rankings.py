"""랭킹. (개발 4단계에서 구현)

- GET /rankings?limit=100
- GET /rankings/me
"""

from fastapi import APIRouter

router = APIRouter(prefix="/rankings", tags=["rankings"])
