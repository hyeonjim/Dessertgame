import secrets

from httpx import AsyncClient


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


async def test_same_nickname_is_ranked_once(client: AsyncClient) -> None:
    nickname = secrets.token_hex(4)
    best_user_id = await login(client, nickname)
    await play(client, 200)
    await login(client, nickname)
    await play(client, 100)

    rankings = (await client.get("/api/rankings?limit=100")).json()
    my_ranking = (await client.get("/api/rankings/me")).json()

    assert [entry["nickname"] for entry in rankings].count(nickname) <= 1
    assert my_ranking["userId"] == best_user_id
    assert my_ranking["bestScore"] == 200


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
