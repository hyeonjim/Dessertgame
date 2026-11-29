"""실시간 1:1 대전 WebSocket.

- WS /ws/battle   방 목록 → 방 입장 → 준비 → 대전(5분) → 결과, 방 채팅

연결은 로비(방 목록)부터 방 안까지 하나로 계속 쓴다. 메시지 규격은 schemas/battle.py,
방 진행 규칙은 services/battle_room.py에 있다.
"""

from typing import Annotated

from fastapi import APIRouter, Cookie, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.core.database import SessionLocal
from app.core.security import AUTH_COOKIE_NAME, decode_access_token
from app.models import User
from app.schemas.battle import client_message_adapter
from app.services.battle_record import save_match_result
from app.services.battle_room import BattleHub, Client

router = APIRouter(prefix="/ws", tags=["battle"])

# 로그인하지 않았을 때 닫는 코드. 4000~4999는 앱이 자유롭게 쓰는 범위다. (HTTP 401을 본떴다)
CLOSE_CODE_UNAUTHORIZED = 4401

hub = BattleHub(save_result=save_match_result)


async def find_user(access_token: str | None) -> User | None:
    """연결 내내 DB 세션을 붙잡지 않도록, 사용자만 읽고 세션을 바로 닫는다."""
    user_id = decode_access_token(access_token) if access_token else None
    if user_id is None:
        return None
    async with SessionLocal() as db:
        return await db.get(User, user_id)


@router.websocket("/battle")
async def battle_socket(
    websocket: WebSocket,
    access_token: Annotated[str | None, Cookie(alias=AUTH_COOKIE_NAME)] = None,
) -> None:
    # 같은 도메인이라 로그인 쿠키가 WebSocket 연결 요청에도 붙어 온다.
    user = await find_user(access_token)
    await websocket.accept()
    if user is None:
        await websocket.close(code=CLOSE_CODE_UNAUTHORIZED)
        return

    client = Client(user_id=user.id, nickname=user.nickname, connection=websocket)
    await hub.connect(client)
    try:
        while True:
            text = await websocket.receive_text()
            try:
                message = client_message_adapter.validate_json(text)
            except ValidationError:
                continue  # 규격에 맞지 않는 메시지는 무시한다.
            await hub.handle(client, message)
    except WebSocketDisconnect:
        pass
    finally:
        await hub.disconnect(client)
