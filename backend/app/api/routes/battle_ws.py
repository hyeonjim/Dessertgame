"""실시간 1:1 대전 WebSocket. (개발 5단계에서 구현)

- WS /ws/battle   매칭 대기열 참가 → 대전 → 결과
"""

from fastapi import APIRouter

router = APIRouter(prefix="/ws", tags=["battle"])
