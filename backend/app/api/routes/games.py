"""싱글 플레이 기록. (개발 4단계에서 구현)

- POST /games               게임 시작 (서버가 시작 시각 기록)
- POST /games/{id}/finish   게임 종료, 점수 제출
"""

from fastapi import APIRouter

router = APIRouter(prefix="/games", tags=["games"])
