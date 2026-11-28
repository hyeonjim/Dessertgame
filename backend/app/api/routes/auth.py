"""인증: 카카오 로그인, 비회원 로그인, 로그아웃. (개발 3단계에서 구현)

- GET  /auth/kakao/login
- GET  /auth/kakao/callback
- POST /auth/guest
- POST /auth/logout
"""

from fastapi import APIRouter

router = APIRouter(prefix="/auth", tags=["auth"])
