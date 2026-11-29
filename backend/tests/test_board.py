from collections.abc import Awaitable, Callable

from httpx import AsyncClient


async def test_comment_and_reply_can_be_written_and_read(
    client: AsyncClient, log_in_with_kakao: Callable[[str], Awaitable[None]]
) -> None:
    await log_in_with_kakao("회원")
    created = await client.post("/api/board/comments", json={"content": " 버그예요 "})
    assert created.status_code == 201
    comment_id = created.json()["id"]

    client.cookies.clear()
    reply = await client.post(
        f"/api/board/comments/{comment_id}/replies", json={"content": "확인했어요"}
    )
    assert reply.status_code == 201

    comments = (await client.get("/api/board/comments")).json()
    assert comments[0] == {
        "id": comment_id,
        "nickname": "회원",
        "content": "버그예요",
        "replyCount": 1,
    }
    replies = (await client.get(f"/api/board/comments/{comment_id}/replies")).json()
    assert replies == [{"id": reply.json()["id"], "nickname": None, "content": "확인했어요"}]


async def test_non_members_are_shown_without_nickname(client: AsyncClient) -> None:
    anonymous = await client.post("/api/board/comments", json={"content": "로그인 안 함"})
    await client.post("/api/auth/guest", json={})
    guest = await client.post("/api/board/comments", json={"content": "게스트 로그인"})

    assert anonymous.status_code == 201
    assert anonymous.json()["nickname"] is None
    assert guest.json()["nickname"] is None
    comments = (await client.get("/api/board/comments")).json()
    assert [item["nickname"] for item in comments[:2]] == [None, None]


async def test_blank_content_and_invalid_parent_are_rejected(client: AsyncClient) -> None:
    comment_id = (await client.post("/api/board/comments", json={"content": "댓글"})).json()["id"]
    reply_id = (
        await client.post(f"/api/board/comments/{comment_id}/replies", json={"content": "답글"})
    ).json()["id"]

    blank = await client.post("/api/board/comments", json={"content": "   "})
    missing = await client.post("/api/board/comments/999999999/replies", json={"content": "답글"})
    nested = await client.post(f"/api/board/comments/{reply_id}/replies", json={"content": "답글"})

    assert blank.status_code == 422
    assert missing.status_code == 404
    assert nested.status_code == 404  # 대댓글에는 다시 답글을 달 수 없다.
    assert (await client.get("/api/board/comments/999999999/replies")).status_code == 404
