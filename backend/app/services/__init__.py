"""비즈니스 로직. 라우터는 요청·응답만 다루고, 실제 처리는 이곳에 둔다.

개발 단계별로 추가할 모듈:
- kakao_client.py     카카오 토큰·사용자 정보 요청 (3단계)
- auth_service.py     로그인, 닉네임 검증 (3단계)
- game_service.py     게임 시작·종료, 점수 검증 (4단계)
- ranking_service.py  랭킹 조회, 내 순위 (4단계)
- matchmaking.py      매칭 대기열 (5단계)
- battle_room.py      대전 방 상태, 승패 판정 (5단계)
"""
