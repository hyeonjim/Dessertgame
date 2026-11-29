from httpx import AsyncClient


async def test_every_visit_is_counted(client: AsyncClient) -> None:
    first = (await client.post("/api/visits")).json()
    second = (await client.post("/api/visits")).json()

    # 다른 테스트와 같은 DB를 쓰므로 정확한 값 대신 늘어난 양을 본다.
    assert second["today"] == first["today"] + 1
    assert second["total"] == first["total"] + 1
    assert second["total"] >= second["today"]
