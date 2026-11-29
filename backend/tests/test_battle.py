"""대전 방 규칙 테스트.

WebSocket 대신 받은 메시지를 모아 두는 가짜 연결을 쓰고, DB 저장도 가짜 함수로 바꾼다.
"""

import asyncio
from typing import Any

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.api.routes.battle_ws import CLOSE_CODE_UNAUTHORIZED
from app.main import app
from app.schemas.battle import client_message_adapter
from app.services.battle_room import BattleHub, Client, MatchResult

COUNTDOWN_SECONDS = 0.01
DURATION_SECONDS = 0.05


class FakeConnection:
    def __init__(self) -> None:
        self.messages: list[dict[str, Any]] = []

    async def send_json(self, data: Any) -> None:
        self.messages.append(data)

    def last(self, message_type: str) -> dict[str, Any]:
        return next(m for m in reversed(self.messages) if m["type"] == message_type)["payload"]


class Setup:
    def __init__(self) -> None:
        self.results: list[MatchResult] = []

        async def save_result(result: MatchResult) -> None:
            self.results.append(result)

        self.hub = BattleHub(save_result, COUNTDOWN_SECONDS, DURATION_SECONDS)

    async def connect(self, user_id: int) -> tuple[Client, FakeConnection]:
        connection = FakeConnection()
        client = Client(user_id=user_id, nickname=f"사용자{user_id}", connection=connection)
        await self.hub.connect(client)
        return client, connection

    async def send(self, client: Client, message: dict[str, Any]) -> None:
        await self.hub.handle(client, client_message_adapter.validate_python(message))


def join(room_id: int) -> dict[str, Any]:
    return {"type": "room.join", "payload": {"roomId": room_id}}


def ready(value: bool = True) -> dict[str, Any]:
    return {"type": "room.ready", "payload": {"ready": value}}


def game_state(score: int) -> dict[str, Any]:
    return {"type": "game.state", "payload": {"items": [[1, 100, 200, 0]], "score": score}}


@pytest.fixture
def setup() -> Setup:
    return Setup()


async def start_game(setup: Setup) -> tuple[Client, Client, FakeConnection, FakeConnection]:
    left, left_connection = await setup.connect(1)
    right, right_connection = await setup.connect(2)
    await setup.send(left, join(1))
    await setup.send(right, join(1))
    await setup.send(left, ready())
    await setup.send(right, ready())
    await asyncio.sleep(COUNTDOWN_SECONDS * 2)  # 카운트다운 중에 보낸 상태는 무시되므로 기다린다.
    return left, right, left_connection, right_connection


async def test_connect_sends_room_list(setup: Setup) -> None:
    _, connection = await setup.connect(1)

    rooms = connection.last("lobby.rooms")["rooms"]
    assert [room["id"] for room in rooms] == [1, 2, 3, 4, 5]
    assert all(room["playerCount"] == 0 and not room["playing"] for room in rooms)


async def test_players_sit_left_then_right_and_third_is_refused(setup: Setup) -> None:
    first, first_connection = await setup.connect(1)
    second, _ = await setup.connect(2)
    third, third_connection = await setup.connect(3)

    await setup.send(first, join(1))
    await setup.send(second, join(1))
    await setup.send(third, join(1))

    seats = first_connection.last("room.state")["seats"]
    assert [seat["userId"] for seat in seats] == [1, 2]
    assert third_connection.last("room.error")["code"] == "room_full"
    assert third_connection.last("lobby.rooms")["rooms"][0]["playerCount"] == 2


async def test_newcomer_takes_empty_left_seat(setup: Setup) -> None:
    first, _ = await setup.connect(1)
    second, second_connection = await setup.connect(2)
    third, _ = await setup.connect(3)
    await setup.send(first, join(1))
    await setup.send(second, join(1))

    await setup.send(first, {"type": "room.leave"})
    await setup.send(third, join(1))

    seats = second_connection.last("room.state")["seats"]
    assert [seat["userId"] for seat in seats] == [3, 2]


async def test_same_user_cannot_take_two_seats(setup: Setup) -> None:
    first_tab, _ = await setup.connect(1)
    second_tab, second_connection = await setup.connect(1)

    await setup.send(first_tab, join(1))
    await setup.send(second_tab, join(2))

    assert second_connection.last("room.error")["code"] == "in_other_window"


async def test_higher_score_wins_when_time_is_up(setup: Setup) -> None:
    left, right, left_connection, right_connection = await start_game(setup)
    assert left_connection.last("game.start")["durationMs"] == DURATION_SECONDS * 1000

    await setup.send(left, game_state(120))
    await setup.send(right, game_state(80))
    assert right_connection.last("opponent.state")["score"] == 120

    await asyncio.sleep(DURATION_SECONDS * 2)

    end = left_connection.last("game.end")
    assert end == {"winnerSeat": 0, "scores": [120, 80], "reason": "timeout"}
    assert setup.results[0].winner_seat == 0
    assert setup.results[0].player_ids == (1, 2)
    assert not left_connection.last("room.state")["playing"]


async def test_equal_score_is_draw(setup: Setup) -> None:
    left, right, left_connection, _ = await start_game(setup)
    await setup.send(left, game_state(50))
    await setup.send(right, game_state(50))

    await asyncio.sleep(DURATION_SECONDS * 2)

    assert left_connection.last("game.end")["winnerSeat"] is None


async def test_leaving_during_game_loses(setup: Setup) -> None:
    left, right, _, right_connection = await start_game(setup)
    await setup.send(left, game_state(500))

    await setup.hub.disconnect(left)

    end = right_connection.last("game.end")
    assert end["winnerSeat"] == 1
    assert end["reason"] == "leave"
    assert len(setup.results) == 1
    # 타이머가 취소되어 시간이 지나도 결과가 두 번 나오지 않는다.
    await asyncio.sleep(DURATION_SECONDS * 2)
    assert len(setup.results) == 1


async def test_chat_reaches_only_same_room(setup: Setup) -> None:
    first, first_connection = await setup.connect(1)
    second, second_connection = await setup.connect(2)
    outsider, outsider_connection = await setup.connect(3)
    await setup.send(first, join(1))
    await setup.send(second, join(1))
    await setup.send(outsider, join(2))

    await setup.send(first, {"type": "chat.send", "payload": {"text": "  안녕  "}})

    message = second_connection.last("chat.message")
    assert message["kind"] == "message"
    assert message["nickname"] == "사용자1"
    assert message["text"] == "안녕"
    assert first_connection.last("chat.message")["text"] == "안녕"
    assert all(
        m["payload"]["kind"] == "join"
        for m in outsider_connection.messages
        if m["type"] == "chat.message"
    )


def test_socket_requires_login() -> None:
    with (
        pytest.raises(WebSocketDisconnect) as error,
        TestClient(app).websocket_connect("/ws/battle") as websocket,
    ):
        websocket.receive_json()

    assert error.value.code == CLOSE_CODE_UNAUTHORIZED
