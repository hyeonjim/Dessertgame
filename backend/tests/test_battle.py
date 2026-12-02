"""대전 방 규칙 테스트.

WebSocket 대신 받은 메시지를 모아 두는 가짜 연결을 쓰고, DB 저장도 가짜 함수로 바꾼다.
"""

import asyncio
from typing import Any

import pytest
from fastapi.testclient import TestClient
from httpx import AsyncClient
from starlette.websockets import WebSocketDisconnect

from app.api.routes.battle_ws import CLOSE_CODE_UNAUTHORIZED
from app.core.security import AUTH_COOKIE_NAME, create_access_token, decode_battle_ticket
from app.main import app
from app.schemas.battle import client_message_adapter
from app.services.battle_room import SPECTATOR_LIMIT, BattleHub, Client, MatchResult

COUNTDOWN_SECONDS = 0.01
DURATION_SECONDS = 0.05


class FakeConnection:
    def __init__(self) -> None:
        self.messages: list[dict[str, Any]] = []

    async def send_json(self, data: Any) -> None:
        self.messages.append(data)

    def payloads(self, message_type: str) -> list[dict[str, Any]]:
        return [message["payload"] for message in self.messages if message["type"] == message_type]

    def last(self, message_type: str) -> dict[str, Any]:
        return self.payloads(message_type)[-1]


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


def sit() -> dict[str, Any]:
    return {"type": "room.sit"}


def ready(value: bool = True) -> dict[str, Any]:
    return {"type": "room.ready", "payload": {"ready": value}}


def game_state(score: int, overflowed: bool = False) -> dict[str, Any]:
    payload = {"items": [[1, 100, 200, 0]], "score": score, "overflowed": overflowed}
    return {"type": "game.state", "payload": payload}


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
    assert [room["id"] for room in rooms] == list(range(1, 11))
    assert all(room["playerCount"] == 0 and not room["playing"] for room in rooms)
    assert rooms[0]["nicknames"] == [None, None]


async def test_players_sit_left_then_right_and_third_spectates(setup: Setup) -> None:
    first, first_connection = await setup.connect(1)
    second, _ = await setup.connect(2)
    third, third_connection = await setup.connect(3)

    await setup.send(first, join(1))
    await setup.send(second, join(1))
    await setup.send(third, join(1))

    seats = third_connection.last("room.state")["seats"]
    assert [seat["userId"] for seat in seats] == [1, 2]
    assert third.room is not None
    notice = first_connection.last("chat.message")
    assert (notice["kind"], notice["nickname"]) == ("join", "사용자3")
    room = third_connection.last("lobby.rooms")["rooms"][0]
    assert room["playerCount"] == 2
    assert room["spectatorCount"] == 1
    assert room["nicknames"] == ["사용자1", "사용자2"]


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
    board = right_connection.last("board.state")
    assert (board["seat"], board["score"], len(board["items"])) == (0, 120, 1)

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


async def test_game_ends_at_once_when_both_overflow(setup: Setup) -> None:
    left, right, left_connection, right_connection = await start_game(setup)

    await setup.send(left, game_state(90, overflowed=True))
    assert right_connection.last("board.state")["overflowed"]
    assert setup.results == []

    await setup.send(right, game_state(40, overflowed=True))

    end = left_connection.last("game.end")
    assert end == {"winnerSeat": 0, "scores": [90, 40], "reason": "overflow"}
    # 타이머가 취소되어 시간이 지나도 결과가 두 번 나오지 않는다.
    await asyncio.sleep(DURATION_SECONDS * 2)
    assert len(setup.results) == 1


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
        payload["kind"] == "join" for payload in outsider_connection.payloads("chat.message")
    )


def test_socket_requires_login() -> None:
    with (
        pytest.raises(WebSocketDisconnect) as error,
        TestClient(app).websocket_connect("/ws/battle") as websocket,
    ):
        websocket.receive_json()

    assert error.value.code == CLOSE_CODE_UNAUTHORIZED


def test_socket_rejects_login_token_as_ticket() -> None:
    """접속권 자리에 로그인 토큰(쿠키 값)을 넣어도 받지 않는다."""
    with (
        pytest.raises(WebSocketDisconnect) as error,
        TestClient(app).websocket_connect(
            f"/ws/battle?ticket={create_access_token(1)}"
        ) as websocket,
    ):
        websocket.receive_json()

    assert error.value.code == CLOSE_CODE_UNAUTHORIZED


async def test_battle_ticket_belongs_to_logged_in_user(client: AsyncClient) -> None:
    login = await client.post("/api/auth/guest", json={})

    response = await client.post("/api/auth/battle-ticket")

    assert response.status_code == 200
    assert decode_battle_ticket(response.json()["ticket"]) == login.json()["id"]


async def test_battle_ticket_requires_login(client: AsyncClient) -> None:
    response = await client.post("/api/auth/battle-ticket")

    assert response.status_code == 401


async def test_battle_ticket_cannot_be_used_as_login_cookie(client: AsyncClient) -> None:
    await client.post("/api/auth/guest", json={})
    ticket = (await client.post("/api/auth/battle-ticket")).json()["ticket"]

    client.cookies.clear()
    client.cookies.set(AUTH_COOKIE_NAME, ticket)
    response = await client.get("/api/users/me")

    assert response.status_code == 401


async def test_spectator_sees_both_boards_and_result(setup: Setup) -> None:
    left, right, _, _ = await start_game(setup)
    await setup.send(left, game_state(30))
    spectator, spectator_connection = await setup.connect(3)

    await setup.send(spectator, join(1))
    # 게임 중에 들어오면 이미 시작한 판의 시간과 지금까지의 보드를 받는다.
    assert spectator_connection.last("game.start")["startsInMs"] <= 0
    boards = spectator_connection.payloads("board.state")
    assert [(board["seat"], board["score"]) for board in boards] == [(0, 30), (1, 0)]

    await setup.send(right, game_state(70))
    assert spectator_connection.last("board.state")["seat"] == 1
    await asyncio.sleep(DURATION_SECONDS * 2)
    assert spectator_connection.last("game.end")["winnerSeat"] == 1
    assert setup.results[0].player_ids == (1, 2)


async def test_spectator_cannot_play_and_leaving_keeps_game(setup: Setup) -> None:
    left, _, left_connection, _ = await start_game(setup)
    spectator, _ = await setup.connect(3)
    await setup.send(spectator, join(1))
    board_count = len(left_connection.payloads("board.state"))

    await setup.send(spectator, game_state(999))
    await setup.send(spectator, {"type": "chat.send", "payload": {"text": "화이팅"}})
    await setup.hub.disconnect(spectator)

    assert len(left_connection.payloads("board.state")) == board_count
    assert left_connection.last("chat.message")["kind"] == "leave"
    assert any(payload["text"] == "화이팅" for payload in left_connection.payloads("chat.message"))
    assert left_connection.last("room.state")["playing"]
    assert setup.results == []


async def test_spectator_takes_empty_seat_by_pressing_join(setup: Setup) -> None:
    first, _ = await setup.connect(1)
    second, second_connection = await setup.connect(2)
    spectator, _ = await setup.connect(3)
    await setup.send(first, join(1))
    await setup.send(second, join(1))
    await setup.send(spectator, join(1))

    # 자리가 다 찼을 때는 참가를 눌러도 관전자로 남는다.
    await setup.send(spectator, sit())
    assert [seat["userId"] for seat in second_connection.last("room.state")["seats"]] == [1, 2]

    # 상대가 나가도 자동으로 앉지 않는다. 준비를 눌러도 관전자 그대로다.
    await setup.send(first, {"type": "room.leave"})
    await setup.send(spectator, ready())
    assert second_connection.last("room.state")["seats"][0] is None

    # 참가를 눌러야 앉고, 준비는 따로 누른다.
    await setup.send(spectator, sit())
    seats = second_connection.last("room.state")["seats"]
    assert seats[0] == {"userId": 3, "nickname": "사용자3", "ready": False}
    assert second_connection.last("lobby.rooms")["rooms"][0]["spectatorCount"] == 0


async def test_spectators_are_limited(setup: Setup) -> None:
    # 선수 2명 + 관전자 SPECTATOR_LIMIT명
    for user_id in range(1, 2 + SPECTATOR_LIMIT + 1):
        client, _ = await setup.connect(user_id)
        await setup.send(client, join(1))
    latecomer, latecomer_connection = await setup.connect(100)

    await setup.send(latecomer, join(1))

    assert latecomer_connection.last("room.error")["code"] == "spectators_full"
    assert latecomer.room is None
