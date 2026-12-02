"""대전 방 10개의 상태와 진행(입장·관전·준비·타이머·승패·채팅)을 서버 메모리에 둔다.

- 자리 2개가 다 찼거나 게임 중인 방에 들어오면 관전자가 된다.
  관전자는 양쪽 보드를 보고 채팅할 수 있다.
- 관전 중에 빈자리가 생기면 참가 버튼(room.sit)으로 그 자리에 앉는다. 준비는 앉은 뒤에 따로 누른다.
- 서버 한 대 구성이라 메모리로 충분하다. 서버를 다시 켜면 방 상태는 사라진다.
- 모든 처리는 이벤트 루프 하나(스레드 하나)에서 돈다. 빈 자리를 찾고 앉히는 사이에 await가 없으므로
  두 사람이 동시에 마지막 자리를 눌러도 한 명만 앉는다. 그래서 따로 Lock을 걸지 않는다.
- 결과 저장은 save_result로 주입받는다. 테스트에서는 DB 없이 가짜 함수를 넣는다.
"""

import asyncio
import contextlib
import logging
import secrets
from collections.abc import Awaitable, Callable, Iterable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Any, Literal, Protocol

from app.schemas.battle import (
    ROOM_COUNT,
    BoardItem,
    ChatSend,
    ClientMessage,
    GameState,
    GameStatePayload,
    RoomJoin,
    RoomLeave,
    RoomReady,
    RoomSit,
)

logger = logging.getLogger(__name__)

SEAT_COUNT = 2
SPECTATOR_LIMIT = 20
COUNTDOWN_SECONDS = 3
BATTLE_DURATION_SECONDS = 300

# timeout: 시간이 끝남 / overflow: 두 사람 모두 통이 넘침 / leave: 한 명이 나가거나 연결이 끊김
EndReason = Literal["timeout", "overflow", "leave"]
# 방에 못 들어간 이유. 화면에 보일 문장은 프론트엔드가 언어에 맞게 고른다.
JoinErrorCode = Literal["already_in_room", "in_other_window", "spectators_full"]
# message: 사용자가 보낸 채팅 / join·leave: 입장·퇴장 알림 (text는 빈 문자열)
ChatKind = Literal["message", "join", "leave"]


class Connection(Protocol):
    """메시지를 보낼 수 있는 연결. 실제로는 FastAPI WebSocket이다."""

    async def send_json(self, data: Any) -> None: ...


@dataclass(eq=False)
class Client:
    """WebSocket 연결 하나 = 접속한 사용자 한 명."""

    user_id: int
    nickname: str
    connection: Connection
    room: Room | None = None
    ready: bool = False
    score: int = 0
    # 통이 넘쳤으면 보드가 멈추고 점수가 고정된다.
    overflowed: bool = False
    # 마지막으로 받은 내 보드. 게임 중에 들어온 관전자에게 보여 준다.
    items: list[BoardItem] = field(default_factory=list)


@dataclass(eq=False)
class Room:
    id: int
    # 자리 0 = 왼쪽, 1 = 오른쪽. 빈 자리는 None
    seats: list[Client | None] = field(default_factory=lambda: [None] * SEAT_COUNT)
    spectators: list[Client] = field(default_factory=list)
    playing: bool = False
    # 카운트다운이 끝나고 실제로 시작하는 시각
    started_at: datetime | None = None
    timer: asyncio.Task[None] | None = None
    seed: int = 0

    @property
    def players(self) -> list[Client]:
        return [client for client in self.seats if client is not None]

    @property
    def members(self) -> list[Client]:
        """방에 있는 모든 사람(선수 + 관전자). 방 상태·채팅·게임 진행은 모두에게 보낸다."""
        return self.players + self.spectators

    def summary(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "playerCount": len(self.players),
            "playing": self.playing,
            "spectatorCount": len(self.spectators),
            # 자리 순서대로 닉네임. 빈 자리는 None
            "nicknames": [client.nickname if client else None for client in self.seats],
        }

    def state_message(self) -> dict[str, Any]:
        seats = [
            {"userId": client.user_id, "nickname": client.nickname, "ready": client.ready}
            if client
            else None
            for client in self.seats
        ]
        return {
            "type": "room.state",
            "payload": {"roomId": self.id, "playing": self.playing, "seats": seats},
        }


@dataclass(frozen=True)
class MatchResult:
    player_ids: tuple[int, int]
    scores: tuple[int, int]
    winner_seat: int | None  # None이면 무승부
    end_reason: EndReason
    started_at: datetime
    ended_at: datetime


SaveResult = Callable[[MatchResult], Awaitable[None]]


class BattleHub:
    """접속한 모든 사용자와 방 10개를 관리한다."""

    def __init__(
        self,
        save_result: SaveResult,
        countdown_seconds: float = COUNTDOWN_SECONDS,
        duration_seconds: float = BATTLE_DURATION_SECONDS,
    ) -> None:
        self.save_result = save_result
        self.countdown_seconds = countdown_seconds
        self.duration_seconds = duration_seconds
        self.clients: set[Client] = set()
        self.rooms = {room_id: Room(room_id) for room_id in range(1, ROOM_COUNT + 1)}

    async def connect(self, client: Client) -> None:
        self.clients.add(client)
        await self._send(client, self._lobby_message())

    async def disconnect(self, client: Client) -> None:
        self.clients.discard(client)
        if client.room:
            await self._leave_room(client)

    async def handle(self, client: Client, message: ClientMessage) -> None:
        match message:
            case RoomJoin(payload=payload):
                await self._join_room(client, payload.room_id)
            case RoomLeave():
                await self._leave_room(client)
            case RoomSit():
                await self._sit(client)
            case RoomReady(payload=payload):
                await self._set_ready(client, payload.ready)
            case GameState(payload=payload):
                await self._relay_game_state(client, payload)
            case ChatSend(payload=payload):
                await self._chat(client, payload.text)

    # ── 방 입장·퇴장·준비 ──

    async def _join_room(self, client: Client, room_id: int) -> None:
        room = self.rooms[room_id]
        error = self._join_error(client, room)
        if error:
            await self._send(client, {"type": "room.error", "payload": {"code": error}})
            return

        client.room = room
        client.ready = False
        if room.playing or None not in room.seats:
            room.spectators.append(client)
        else:
            # 들어온 순서대로 왼쪽부터 채운다. 왼쪽 사람이 나갔으면 다음 사람이 왼쪽에 앉는다.
            room.seats[room.seats.index(None)] = client
        await self._broadcast(room.members, room.state_message())
        if room.playing:
            await self._send_game_in_progress(room, client)
        await self._broadcast_chat(room, "join", client.nickname)
        await self._broadcast_lobby()

    def _join_error(self, client: Client, room: Room) -> JoinErrorCode | None:
        if client.room:
            return "already_in_room"
        if any(
            member.user_id == client.user_id
            for other in self.rooms.values()
            for member in other.members
        ):
            return "in_other_window"
        is_spectator = room.playing or None not in room.seats
        if is_spectator and len(room.spectators) >= SPECTATOR_LIMIT:
            return "spectators_full"
        return None

    async def _leave_room(self, client: Client) -> None:
        room = client.room
        if room is None:
            return
        if client in room.spectators:
            room.spectators.remove(client)
        else:
            # 게임 중에 선수가 나가면 남은 사람이 이긴다.
            if room.playing:
                await self._end_game(room, "leave", leaver=client)
            room.seats[room.seats.index(client)] = None
        client.room = None
        client.ready = False
        await self._broadcast(room.members, room.state_message())
        await self._broadcast_chat(room, "leave", client.nickname)
        await self._broadcast_lobby()

    async def _sit(self, client: Client) -> None:
        """관전자가 참가 버튼을 누르면 빈자리에 앉는다. 준비는 따로 눌러야 한다."""
        room = client.room
        if room is None or room.playing or client not in room.spectators or None not in room.seats:
            return
        room.spectators.remove(client)
        room.seats[room.seats.index(None)] = client
        await self._broadcast(room.members, room.state_message())
        await self._broadcast_lobby()

    async def _set_ready(self, client: Client, ready: bool) -> None:
        room = client.room
        if room is None or room.playing:
            return
        # 관전자는 먼저 참가(room.sit)해서 자리에 앉아야 준비할 수 있다.
        if client in room.spectators:
            return
        client.ready = ready
        await self._broadcast(room.members, room.state_message())
        if None not in room.seats and all(player.ready for player in room.players):
            await self._start_game(room)

    # ── 게임 진행 ──

    async def _start_game(self, room: Room) -> None:
        room.playing = True
        room.started_at = datetime.now(UTC) + timedelta(seconds=self.countdown_seconds)
        for player in room.players:
            player.score = 0
            player.items = []
            player.overflowed = False

        # 시각 대신 "몇 ms 뒤"를 보낸다.
        # 사용자 컴퓨터 시계가 서버와 달라도 카운트다운이 어긋나지 않는다.
        # 두 사람에게 같은 시드를 줘서 떨어지는 디저트 순서를 같게 만든다.
        room.seed = secrets.randbelow(2**32)
        await self._broadcast(room.members, self._game_start_message(room))
        await self._broadcast(room.members, room.state_message())
        await self._broadcast_lobby()
        room.timer = asyncio.create_task(self._end_when_time_is_up(room))

    def _game_start_message(self, room: Room) -> dict[str, Any]:
        assert room.started_at
        starts_in = room.started_at - datetime.now(UTC)
        return {
            "type": "game.start",
            "payload": {
                "seed": room.seed,
                # 게임 중에 들어온 관전자에게는 음수(이미 시작한 지 몇 ms)가 간다.
                "startsInMs": round(starts_in.total_seconds() * 1000),
                "durationMs": round(self.duration_seconds * 1000),
            },
        }

    async def _send_game_in_progress(self, room: Room, spectator: Client) -> None:
        """게임 중에 들어온 관전자에게 남은 시간과 양쪽 보드를 보낸다."""
        await self._send(spectator, self._game_start_message(room))
        for seat, player in enumerate(room.seats):
            assert player
            await self._send(spectator, self._board_message(seat, player))

    @staticmethod
    def _board_message(seat: int, player: Client) -> dict[str, Any]:
        return {
            "type": "board.state",
            "payload": {
                "seat": seat,
                "items": player.items,
                "score": player.score,
                "overflowed": player.overflowed,
            },
        }

    async def _end_when_time_is_up(self, room: Room) -> None:
        await asyncio.sleep(self.countdown_seconds + self.duration_seconds)
        await self._end_game(room, "timeout")

    async def _relay_game_state(self, client: Client, state: GameStatePayload) -> None:
        """내 보드와 점수를 기록하고 방의 다른 사람(상대·관전자)에게 그대로 전달한다.

        두 사람 모두 통이 넘쳤으면 남은 시간과 상관없이 판을 끝낸다.
        카운트다운 중에 온 상태와 관전자가 보낸 상태는 무시한다.
        """
        room = client.room
        if (
            room is None
            or client not in room.seats
            or not room.playing
            or datetime.now(UTC) < room.started_at
        ):
            return
        client.score = state.score
        client.items = state.items
        client.overflowed = state.overflowed
        message = self._board_message(room.seats.index(client), client)
        await self._broadcast([member for member in room.members if member is not client], message)
        if all(player.overflowed for player in room.players):
            await self._end_game(room, "overflow")

    async def _end_game(self, room: Room, reason: EndReason, leaver: Client | None = None) -> None:
        if not room.playing:
            return
        room.playing = False
        # 나가서 끝난 경우에는 아직 돌고 있는 타이머를 멈춘다.
        # (시간이 끝나 타이머가 이 함수를 부른 경우, 스스로를 취소하지 않게 확인)
        if room.timer and room.timer is not asyncio.current_task():
            room.timer.cancel()
        room.timer = None

        left_player, right_player = room.seats
        assert left_player and right_player and room.started_at
        scores = (left_player.score, right_player.score)
        if leaver:
            winner_seat = 1 - room.seats.index(leaver)
        elif scores[0] == scores[1]:
            winner_seat = None
        else:
            winner_seat = 0 if scores[0] > scores[1] else 1

        for player in room.players:
            player.ready = False
        await self._broadcast(
            room.members,
            {
                "type": "game.end",
                "payload": {"winnerSeat": winner_seat, "scores": list(scores), "reason": reason},
            },
        )
        await self._broadcast(room.members, room.state_message())
        await self._broadcast_lobby()

        result = MatchResult(
            player_ids=(left_player.user_id, right_player.user_id),
            scores=scores,
            winner_seat=winner_seat,
            end_reason=reason,
            started_at=room.started_at,
            ended_at=datetime.now(UTC),
        )
        try:
            await self.save_result(result)
        except Exception:
            # 저장에 실패해도 방은 계속 쓸 수 있어야 한다.
            logger.exception("대전 결과를 저장하지 못했습니다: %s", result)

    # ── 채팅 ──

    async def _chat(self, client: Client, text: str) -> None:
        if client.room:
            await self._broadcast_chat(client.room, "message", client.nickname, text)

    async def _broadcast_chat(
        self, room: Room, kind: ChatKind, nickname: str, text: str = ""
    ) -> None:
        sent_at = datetime.now(UTC).isoformat()
        await self._broadcast(
            room.members,
            {
                "type": "chat.message",
                "payload": {"kind": kind, "nickname": nickname, "text": text, "sentAt": sent_at},
            },
        )

    # ── 보내기 ──

    def _lobby_message(self) -> dict[str, Any]:
        rooms = [room.summary() for room in self.rooms.values()]
        return {"type": "lobby.rooms", "payload": {"rooms": rooms}}

    async def _broadcast_lobby(self) -> None:
        """방 인원·상태가 바뀌면 접속한 모든 사람에게 방 목록을 다시 보낸다."""
        await self._broadcast(self.clients, self._lobby_message())

    async def _broadcast(self, clients: Iterable[Client], message: dict[str, Any]) -> None:
        await asyncio.gather(*(self._send(client, message) for client in list(clients)))

    @staticmethod
    async def _send(client: Client, message: dict[str, Any]) -> None:
        # 이미 끊긴 연결에 보내면 예외가 난다.
        # 정리는 연결 종료 처리(disconnect)가 맡으므로 여기서는 무시한다.
        with contextlib.suppress(Exception):
            await client.connection.send_json(message)
