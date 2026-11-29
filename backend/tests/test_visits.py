from httpx import AsyncClient


async def test_visit_is_counted_once_a_day_per_browser(client: AsyncClient) -> None:
    first = (await client.post("/api/visits")).json()
    again = (await client.post("/api/visits")).json()
    # 쿠키를 지우면 다른 브라우저로 본다.
    client.cookies.clear()
    other = (await client.post("/api/visits")).json()

    # 다른 테스트와 같은 DB를 쓰므로 정확한 값 대신 늘어난 양을 본다.
    assert again == first
    assert other["today"] == first["today"] + 1
    assert other["total"] == first["total"] + 1
    assert other["total"] >= other["today"]
