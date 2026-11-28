"""카카오 로그인: 인가 주소 만들기, 인가 코드로 사용자 정보 받기."""

from dataclasses import dataclass
from urllib.parse import urlencode

import httpx

from app.core.config import get_settings

KAKAO_AUTH_URL = "https://kauth.kakao.com"
KAKAO_API_URL = "https://kapi.kakao.com"

# 두 글자 성. 이 성으로 시작하는 네 글자 이름은 앞 두 글자를 성으로 본다.
TWO_LETTER_SURNAMES = ("남궁", "황보", "제갈", "선우", "독고", "사공", "서문")


@dataclass(frozen=True)
class KakaoProfile:
    kakao_id: str
    nickname: str
    profile_image_url: str | None


def authorize_url(state: str) -> str:
    settings = get_settings()
    query = urlencode(
        {
            "client_id": settings.kakao_client_id,
            "redirect_uri": settings.kakao_redirect_uri,
            "response_type": "code",
            "state": state,
        }
    )
    return f"{KAKAO_AUTH_URL}/oauth/authorize?{query}"


def remove_surname(name: str) -> str:
    """한글 실명처럼 보이면 성을 뺀다. (홍길동 → 길동, 남궁민수 → 민수)
    그 밖의 닉네임은 그대로 둔다."""
    if not all("가" <= letter <= "힣" for letter in name):
        return name
    if len(name) == 3:
        return name[1:]
    if len(name) == 4 and name.startswith(TWO_LETTER_SURNAMES):
        return name[2:]
    return name


async def fetch_profile(code: str) -> KakaoProfile:
    """인가 코드로 토큰을 받은 뒤 사용자 정보(닉네임, 프로필 사진)를 조회한다."""
    settings = get_settings()
    async with httpx.AsyncClient(timeout=5) as client:
        token_response = await client.post(
            f"{KAKAO_AUTH_URL}/oauth/token",
            data={
                "grant_type": "authorization_code",
                "client_id": settings.kakao_client_id,
                "client_secret": settings.kakao_client_secret,
                "redirect_uri": settings.kakao_redirect_uri,
                "code": code,
            },
        )
        token_response.raise_for_status()
        user_response = await client.get(
            f"{KAKAO_API_URL}/v2/user/me",
            headers={"Authorization": f"Bearer {token_response.json()['access_token']}"},
        )
        user_response.raise_for_status()

    body = user_response.json()
    profile = body.get("kakao_account", {}).get("profile", {})
    nickname = remove_surname(profile.get("nickname", "").strip())[:12] or "카카오사용자"
    image_url = profile.get("thumbnail_image_url")
    # 카카오가 http 주소를 주기도 해서, https 사이트에서 막히지 않게 바꾼다.
    if image_url:
        image_url = image_url.replace("http://", "https://", 1)
    return KakaoProfile(kakao_id=str(body["id"]), nickname=nickname, profile_image_url=image_url)
