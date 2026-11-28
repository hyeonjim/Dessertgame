from httpx import AsyncClient


async def login(client: AsyncClient, nickname: str) -> int:
    response = await client.post("/api/auth/guest", json={"nickname": nickname})
    return response.json()["id"]


async def play(client: AsyncClient, score: int) -> int:
    game_id = (await client.post("/api/games")).json()["gameId"]
    response = await client.post(
        f"/api/games/{game_id}/finish", json={"score": score, "maxStage": 3}
    )
    return response.status_code


async def test_finished_game_updates_best_score_and_ranking(client: AsyncClient) -> None:
    user_id = await login(client, "랭킹도전")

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
    await login(client, "기록없음")

    response = await client.get("/api/rankings/me")

    assert response.status_code == 200
    assert response.json() is None


async def test_game_cannot_be_finished_twice(client: AsyncClient) -> None:
    await login(client, "두번제출")
    game_id = (await client.post("/api/games")).json()["gameId"]
    body = {"score": 100, "maxStage": 2}

    first = await client.post(f"/api/games/{game_id}/finish", json=body)
    second = await client.post(f"/api/games/{game_id}/finish", json=body)

    assert first.status_code == 204
    assert second.status_code == 409


async def test_other_users_game_cannot_be_finished(client: AsyncClient) -> None:
    await login(client, "주인")
    game_id = (await client.post("/api/games")).json()["gameId"]

    await login(client, "남의게임")
    response = await client.post(f"/api/games/{game_id}/finish", json={"score": 100, "maxStage": 2})

    assert response.status_code == 404


async def test_games_require_login(client: AsyncClient) -> None:
    assert (await client.post("/api/games")).status_code == 401
