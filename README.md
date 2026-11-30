# <img src="frontend/src/assets/desserts/09.webp" alt="" width="40" align="center"> Dessertgame

<a href="https://dessertgame.vercel.app"><img src="docs/images/play-button.svg" alt="게임 플레이하기" width="180"></a>

디저트를 떨어뜨려 같은 디저트끼리 합쳐 2단케이크까지 완성하는 **물리 퍼즐게임**입니다.
최고 점수에 도전해 랭킹에 오르거나, **실시간 1:1 대전**을 할 수 있습니다.

<!-- 줄마다 두 이미지 높이가 같아지도록 가로세로 비율대로 너비를 나눴다. -->
<table>
  <tr>
    <td align="center"><img src="docs/images/screenshot.webp" alt="웹" width="602"><br><b>웹</b></td>
    <td align="center"><img src="docs/images/mobile.webp" alt="모바일" width="178"><br><b>모바일</b></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center"><img src="docs/images/battle.webp" alt="1:1 대전" width="577"><br><b>1:1 대전</b></td>
    <td align="center"><img src="docs/images/gameplay.webp" alt="플레이 화면" width="203"><br><b>플레이 화면</b></td>
  </tr>
</table>

| 항목 | 내용 |
|---|---|
| 플랫폼 | Web App (데스크톱·모바일 반응형) |
| 개발 기간 | 2026.11.28 ~ 2026.11.29 |
| 개발 인원 | 1인 (기획·디자인·프론트엔드·백엔드·배포 전담) |

## 주요 기능

- **싱글 플레이**: 디저트를 합쳐 최고 점수에 도전하고, 기록을 랭킹에 올립니다.
- **실시간 1:1 대전**: 실시간으로 5분 동안 점수를 대결하고, 상대 플레이를 실시간으로 봅니다. 방 안에서 채팅도 할 수 있고 관전기능이 있습니다.
- **랭킹**: 최고 점수 순위와 내 순위를 보여 줍니다.
- **로그인**: 비회원 로그인과 카카오 소셜 로그인을 지원합니다.
- **웹과 모바일**: 웹과 모바일에서 둘 다 플레이 가능합니다.

## 플레이 과정

1. 떨어뜨릴 위치를 정해 디저트를 떨어뜨립니다.
2. 같은 디저트 두 개가 부딪히면 다음 단계 디저트로 합쳐지고 점수를 얻습니다.
3. 총 11단계를 거쳐 마지막 단계인 **2단케이크**를 완성합니다.
4. 디저트가 기준선을 넘으면 게임이 끝납니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 프론트엔드 | React 19, TypeScript 6, Vite 8, React Router 8, TanStack Query 5, Zustand 5, Tailwind CSS 4, matter-js |
| 백엔드 | Python 3.14, FastAPI, WebSocket, SQLAlchemy 2 (async), Alembic, Pydantic 2, uv |
| DB | PostgreSQL (Supabase) |
| 인증 | 카카오 OAuth, JWT (HttpOnly 쿠키) |
| 인프라 | Vercel(프론트엔드), Render(백엔드, Docker), Docker Compose(로컬) |
| CI/CD | GitHub Actions |
| 테스트 | Vitest, pytest |
| AI | Claude(코드 작성), Gemini(이미지 생성) |
| 디자인 | Figma |

## 아키텍처

```
브라우저 ── HTTPS ──▶ Vercel ─ React 정적 파일
                        │  /api/* 를 그대로 넘김 (rewrite)
                        ▼
                      Render ─ FastAPI (Docker)
                        │       REST API + WebSocket(/ws/battle)
                        ▼
               Supabase PostgreSQL

GitHub push ─▶ GitHub Actions(검사·테스트) ─▶ 통과한 main 커밋만 Render 배포
            └─▶ Vercel 이 프론트엔드를 바로 빌드·배포
```

브라우저는 Vercel 도메인만 보므로 CORS 없이 동작하고, 인증 쿠키도 같은 도메인 쿠키로 쓰입니다.

대전 방 상태(입장·준비·타이머·채팅)는 서버 한 대의 메모리에서 관리하고, 끝난 대전의 결과만 DB에 저장합니다.

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/health` | 서버·DB 상태 |
| GET | `/api/auth/kakao/login` | 카카오 로그인 시작 |
| GET | `/api/auth/kakao/callback` | 카카오 로그인 콜백 |
| POST | `/api/auth/guest` | 비회원 로그인 |
| POST | `/api/auth/logout` | 로그아웃 |
| GET | `/api/users/me` | 내 정보 |
| PATCH | `/api/users/me` | 닉네임 변경 |
| DELETE | `/api/users/me` | 탈퇴 (기록·게시글 함께 삭제) |
| POST | `/api/games` | 게임 시작 |
| POST | `/api/games/{id}/finish` | 게임 종료, 점수 제출 |
| GET | `/api/rankings` | 전체 랭킹 |
| GET | `/api/rankings/me` | 내 순위 |
| POST | `/api/visits` | 방문 기록(하루 한 번), 오늘·누적 방문 수 |
| GET | `/api/board/comments` | 게시판 댓글 목록 |
| POST | `/api/board/comments` | 댓글 쓰기 |
| GET | `/api/board/comments/{id}/replies` | 대댓글 목록 |
| POST | `/api/board/comments/{id}/replies` | 대댓글 쓰기 |
| DELETE | `/api/board/comments/{id}` | 댓글·대댓글 삭제 (본인, 관리자) |
| WS | `/ws/battle` | 실시간 1:1 대전 |

## 폴더 구조

```
.
├── frontend/              React 앱 (+ Vercel 설정 vercel.json)
│   └── src/
│       ├── app/           라우터, 전역 Provider
│       ├── pages/         로비, 싱글 플레이, 대전, 랭킹
│       ├── features/      game · battle · auth · ranking · board · sound · visits
│       ├── shared/        API 클라이언트, 공용 타입·컴포넌트
│       └── styles/        global.css
├── backend/               FastAPI 앱
│   ├── app/
│   │   ├── api/routes/    REST API, 대전 WebSocket
│   │   ├── models/        SQLAlchemy 모델
│   │   ├── schemas/       Pydantic 스키마
│   │   └── services/      대전 방 진행, 결과 저장, 카카오 연동
│   └── migrations/        Alembic 마이그레이션
├── .github/workflows/     CI
├── render.yaml            Render 백엔드 서비스 설정
└── compose.yaml           로컬 개발용 (PostgreSQL + API)
```
