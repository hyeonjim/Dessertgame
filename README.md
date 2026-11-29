# 🎂 Dessertgame

디저트를 떨어뜨려 같은 디저트끼리 합쳐 **2단케이크**까지 완성하는 물리 퍼즐 웹게임입니다.
혼자 최고 점수에 도전해 랭킹에 오르거나, **실시간 1:1 대전**을 할 수 있습니다.


| 항목 | 내용 |
|---|---|
| 개발 기간 | 2026.11.28 ~ 2026.11.29 |
| 개발 인원 | 1인 (기획·디자인·프론트엔드·백엔드·배포 전담) |

## 주요 기능

### 혼자 하기

- matter-js 물리 엔진으로 재료를 떨어뜨리고, 같은 단계 두 개가 부딪히면 다음 단계 하나로 합쳐집니다.
- 떨어뜨리는 재료는 1~5단계 중에서 나오고, 다음에 나올 재료를 미리 보여 줍니다.
- 재료가 기준선을 넘은 채로 잠시 머무르면 게임이 끝납니다.
- 게임이 끝나면 점수가 서버에 저장되고, 최고 점수를 넘으면 랭킹에 바로 반영됩니다.

### 실시간 1:1 대전

- WebSocket 연결 하나로 방 목록 → 입장 → 준비 → 대전 → 결과까지 이어집니다.
- 방은 5개, 방마다 2자리입니다. 두 사람이 모두 준비하면 3초 카운트다운 뒤 5분 동안 겨룹니다.
- 두 사람은 같은 시드를 받아 **같은 재료 순서**로 플레이하고, 상대 보드와 점수를 실시간으로 봅니다.
- 시간이 끝나면 점수가 높은 쪽이 이기고, 한 명이 나가거나 연결이 끊기면 남은 사람이 이깁니다.
- 대전 결과는 저장되어 프로필의 승·패·승률에 쌓이고, 방 안에서 채팅을 할 수 있습니다.

### 랭킹

- 전체 기간 최고 점수 순위입니다. 동점이면 먼저 달성한 사람이 앞섭니다.
- 1~3등은 금·은·동 메달로 표시하고, 내 순위는 따로 카드로 보여 줍니다.

### 로그인과 프로필

- 카카오 로그인 또는 닉네임만 정하는 비회원 로그인(랜덤 닉네임 기본값)을 지원합니다.
- 인증은 JWT를 HttpOnly 쿠키에 담아 처리합니다.
- 프로필 창에서 닉네임을 바꾸고 대전 전적을 확인할 수 있습니다. 카카오 사용자는 프로필 사진도 보입니다.

### 그 밖에

- 배경음악과 효과음을 켜고 끌 수 있습니다.
- 모바일 화면에 맞춘 반응형 레이아웃을 지원합니다.

## 합체 단계

총 11단계로 구성되어 있으며 합체로 만들어진 단계가 높을수록 점수가 커지고, 2단케이크 두 개를 합치면 보너스 점수를 받고 사라집니다.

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
| POST | `/api/games` | 게임 시작 |
| POST | `/api/games/{id}/finish` | 게임 종료, 점수 제출 |
| GET | `/api/rankings` | 전체 랭킹 |
| GET | `/api/rankings/me` | 내 순위 |
| POST | `/api/visits` | 방문 기록, 오늘·누적 방문 수 |
| WS | `/ws/battle` | 실시간 1:1 대전 |

## 폴더 구조

```
.
├── frontend/              React 앱 (+ Vercel 설정 vercel.json)
│   └── src/
│       ├── app/           라우터, 전역 Provider
│       ├── pages/         로비, 혼자 하기, 대전, 랭킹
│       ├── features/      game · battle · auth · ranking · sound · visits
│       ├── shared/        API 클라이언트, 공용 타입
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
