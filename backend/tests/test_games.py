import secrets
from typing import Any

from httpx import AsyncClient

from app.api.routes.ranking_ws import connections


async def login(client: AsyncClient, nickname: str | None = None) -> int:
    """새 비회원으로 로그인한다. 닉네임을 정하지 않으면 다른 기록과 겹치지 않는 값을 쓴다."""
    response = await client.post("/api/auth/guest", json={})
    await client.patch("/api/users/me", json={"nickname": nickname or secrets.token_hex(4)})
    return response.json()["id"]


async def play(client: AsyncClient, score: int) -> int:
    game_id = (await client.post("/api/games")).json()["gameId"]
    response = await client.post(
        f"/api/games/{game_id}/finish", json={"score": score, "maxStage": 3}
    )
    return response.status_code


async def test_finished_game_updates_best_score_and_ranking(client: AsyncClient) -> None:
    user_id = await login(client)

    assert await play(client, 50_000_000) == 204
    assert await play(client, 10) == 204  # 낮은 점수는 최고 점수를 바꾸지 않는다.

    me = (await client.get("/api/users/me")).json()
    assert me["bestScore"] == 50_000_000

    my_ranking = (await client.get("/api/rankings/me")).json()
    assert my_ranking["userId"] == user_id
    assert my_ranking["bestScore"] == 50_000_000

    rankings = (await client.get("/api/rankings?limit=100")).json()
    assert any(entry["userId"] == user_id for entry in rankings)
    ranks = [entry["rank"] for entry in rankings]
    assert ranks == sorted(ranks)


async def test_user_without_record_has_no_ranking(client: AsyncClient) -> None:
    await login(client)

    response = await client.get("/api/rankings/me")

    assert response.status_code == 200
    assert response.json() is None


async def test_same_nickname_is_ranked_separately(client: AsyncClient) -> None:
    nickname = secrets.token_hex(4)
    first_user_id = await login(client, nickname)
    await play(client, 50_000_200)
    second_user_id = await login(client, nickname)
    await play(client, 50_000_100)

    rankings = (await client.get("/api/rankings?limit=100")).json()
    my_ranking = (await client.get("/api/rankings/me")).json()

    ranked_user_ids = {entry["userId"] for entry in rankings}
    assert {first_user_id, second_user_id} <= ranked_user_ids
    assert my_ranking["userId"] == second_user_id
    assert my_ranking["bestScore"] == 50_000_100


class FakeConnection:
    def __init__(self) -> None:
        self.messages: list[Any] = []

    async def send_json(self, data: Any) -> None:
        self.messages.append(data)


async def test_leader_is_announced_when_best_score_is_updated(client: AsyncClient) -> None:
    nickname = secrets.token_hex(4)
    await login(client, nickname)
    rankings = (await client.get("/api/rankings?limit=1")).json()
    top_score = rankings[0]["bestScore"] if rankings else 0
    connection = FakeConnection()
    connections.add(connection)
    try:
        await play(client, top_score + 1)
        await play(client, top_score + 2)  # 같은 1위에서 점수만 올림
        await play(client, 1)  # 최고 점수가 아니면 보내지 않음
    finally:
        connections.discard(connection)

    assert connection.messages == [
        {"leader": {"rank": 1, "nickname": nickname}},
        {"leader": {"rank": 1, "nickname": nickname}},
    ]


async def test_game_cannot_be_finished_twice(client: AsyncClient) -> None:
    await login(client)
    game_id = (await client.post("/api/games")).json()["gameId"]
    body = {"score": 100, "maxStage": 2}

    first = await client.post(f"/api/games/{game_id}/finish", json=body)
    second = await client.post(f"/api/games/{game_id}/finish", json=body)

    assert first.status_code == 204
    assert second.status_code == 409


async def test_other_users_game_cannot_be_finished(client: AsyncClient) -> None:
    await login(client)
    game_id = (await client.post("/api/games")).json()["gameId"]

    await login(client)
    response = await client.post(f"/api/games/{game_id}/finish", json={"score": 100, "maxStage": 2})

    assert response.status_code == 404


async def test_games_require_login(client: AsyncClient) -> None:
    assert (await client.post("/api/games")).status_code == 401
