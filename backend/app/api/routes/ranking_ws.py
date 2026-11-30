"""랭킹 변경 알림 WebSocket.

- WS /ws/rankings   누군가 최고 점수를 갱신하면 알려 준다. 로그인 없이 받는다.

접속 목록을 메모리에 두므로 서버가 한 대일 때만 모두에게 전달된다.
"""

import asyncio

from fastapi import APIRouter, WebSocket

from app.schemas.ranking import RankingNotice

router = APIRouter(prefix="/ws", tags=["rankings"])

connections: set[WebSocket] = set()


@router.websocket("/rankings")
async def ranking_socket(websocket: WebSocket) -> None:
    await websocket.accept()
    connections.add(websocket)
    try:
        # 받을 메시지는 없고, 연결이 끊길 때까지 기다린다.
        async for _ in websocket.iter_text():
            pass
    finally:
        connections.discard(websocket)


async def broadcast_ranking_notice(notice: RankingNotice) -> None:
    message = notice.model_dump(by_alias=True)
    # 이미 끊긴 연결에 보내다 실패해도 나머지에는 계속 보낸다.
    await asyncio.gather(
        *(connection.send_json(message) for connection in connections), return_exceptions=True
    )
