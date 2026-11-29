"""실시간 대전 WebSocket(/ws/battle)에서 클라이언트가 보내는 메시지.

모든 메시지는 { "type": ..., "payload": ... } 형태의 JSON이다.
프론트엔드 features/battle/protocol.ts 와 맞춘다.
type 값으로 어떤 모델로 검사할지 고른다. (Pydantic discriminated union)
서버가 보내는 메시지는 services/battle_room.py 에서 만든다.
접속권 발급 응답(BattleTicketResponse)도 여기 둔다.
"""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, TypeAdapter
from pydantic.alias_generators import to_camel

ROOM_COUNT = 10
CHAT_MAX_LENGTH = 100
# 보드에 동시에 놓일 수 있는 재료 수보다 넉넉하게 잡은 상한. 지나치게 큰 메시지를 막는다.
BOARD_MAX_ITEMS = 300

# 보드 위 재료 하나: [단계, x, y, 각도]
BoardItem = tuple[int, float, float, float]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)


class RoomJoinPayload(CamelModel):
    room_id: Annotated[int, Field(ge=1, le=ROOM_COUNT)]


class RoomJoin(BaseModel):
    type: Literal["room.join"]
    payload: RoomJoinPayload


class RoomLeave(BaseModel):
    type: Literal["room.leave"]


class RoomReadyPayload(BaseModel):
    ready: bool


class RoomReady(BaseModel):
    type: Literal["room.ready"]
    payload: RoomReadyPayload


class GameStatePayload(BaseModel):
    items: Annotated[list[BoardItem], Field(max_length=BOARD_MAX_ITEMS)]
    score: Annotated[int, Field(ge=0)]


class GameState(BaseModel):
    type: Literal["game.state"]
    payload: GameStatePayload


class ChatSendPayload(BaseModel):
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=CHAT_MAX_LENGTH)
    ]


class ChatSend(BaseModel):
    type: Literal["chat.send"]
    payload: ChatSendPayload


ClientMessage = Annotated[
    RoomJoin | RoomLeave | RoomReady | GameState | ChatSend, Field(discriminator="type")
]

client_message_adapter: TypeAdapter[ClientMessage] = TypeAdapter(ClientMessage)


class BattleTicketResponse(BaseModel):
    """POST /api/auth/battle-ticket 응답. WebSocket 주소 뒤에 ?ticket= 으로 붙인다."""

    ticket: str
