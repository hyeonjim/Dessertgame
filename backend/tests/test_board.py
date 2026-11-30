import secrets

from httpx import AsyncClient
from sqlalchemy import update

from app.core.database import SessionLocal
from app.models import User
from tests.conftest import KakaoLogin


async def test_comment_and_reply_can_be_written_and_read(
    client: AsyncClient, log_in_with_kakao: KakaoLogin
) -> None:
    nickname = secrets.token_hex(4)
    await log_in_with_kakao(nickname)
    created = await client.post("/api/board/comments", json={"content": " 버그예요 "})
    assert created.status_code == 201
    comment_id = created.json()["id"]

    client.cookies.clear()
    reply = await client.post(
        f"/api/board/comments/{comment_id}/replies", json={"content": "확인했어요"}
    )
    assert reply.status_code == 201

    comments = (await client.get("/api/board/comments")).json()["comments"]
    assert comments[0] == {
        "id": comment_id,
        "nickname": nickname,
        "content": "버그예요",
        "canDelete": False,
        "replyCount": 1,
    }
    replies = (await client.get(f"/api/board/comments/{comment_id}/replies")).json()
    assert replies == [
        {"id": reply.json()["id"], "nickname": None, "content": "확인했어요", "canDelete": False}
    ]


async def test_only_anonymous_comments_have_no_nickname(client: AsyncClient) -> None:
    anonymous = await client.post("/api/board/comments", json={"content": "로그인 안 함"})
    user = (await client.post("/api/auth/guest", json={})).json()
    guest = await client.post("/api/board/comments", json={"content": "게스트 로그인"})

    assert anonymous.status_code == 201
    assert anonymous.json()["nickname"] is None
    assert guest.json()["nickname"] == user["nickname"]
    comments = (await client.get("/api/board/comments")).json()["comments"]
    assert [item["nickname"] for item in comments[:2]] == [user["nickname"], None]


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


async def test_only_author_can_delete_and_replies_are_deleted_together(
    client: AsyncClient,
) -> None:
    anonymous_id = (await client.post("/api/board/comments", json={"content": "익명"})).json()["id"]
    assert (await client.delete(f"/api/board/comments/{anonymous_id}")).status_code == 401

    await client.post("/api/auth/guest", json={})
    comment = (await client.post("/api/board/comments", json={"content": "내 글"})).json()
    path = f"/api/board/comments/{comment['id']}"
    reply_id = (await client.post(f"{path}/replies", json={"content": "답글"})).json()["id"]
    assert comment["canDelete"] is True
    assert (await client.delete(f"/api/board/comments/{anonymous_id}")).status_code == 403

    author_cookies = dict(client.cookies)
    client.cookies.clear()
    await client.post("/api/auth/guest", json={})
    assert (await client.delete(path)).status_code == 403

    client.cookies.clear()
    client.cookies.update(author_cookies)
    assert (await client.delete(path)).status_code == 204
    assert (await client.get(f"{path}/replies")).status_code == 404
    assert (await client.delete(f"/api/board/comments/{reply_id}")).status_code == 404


async def test_admin_can_delete_any_comment(client: AsyncClient) -> None:
    comment_id = (await client.post("/api/board/comments", json={"content": "익명"})).json()["id"]
    admin_id = (await client.post("/api/auth/guest", json={})).json()["id"]
    async with SessionLocal() as db:
        await db.execute(update(User).where(User.id == admin_id).values(is_admin=True))
        await db.commit()

    comments = (await client.get("/api/board/comments")).json()["comments"]
    assert comments[0]["canDelete"] is True
    assert (await client.delete(f"/api/board/comments/{comment_id}")).status_code == 204


async def test_comments_are_paged_by_ten(client: AsyncClient) -> None:
    ids = [
        (await client.post("/api/board/comments", json={"content": f"글 {number}"})).json()["id"]
        for number in range(11)
    ]

    first = (await client.get("/api/board/comments")).json()
    second = (await client.get("/api/board/comments?page=2")).json()
    beyond = (await client.get("/api/board/comments?page=999999")).json()

    assert first["page"] == 1
    assert [item["id"] for item in first["comments"]] == ids[:0:-1]
    assert second["comments"][0]["id"] == ids[0]
    assert beyond["page"] == beyond["totalPages"]
    assert (await client.get("/api/board/comments?page=0")).status_code == 422
