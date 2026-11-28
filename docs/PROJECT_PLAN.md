# 프로젝트 뼈대 계획서

> 디저트 머지 퍼즐 + 실시간 1:1 대전 웹게임 (포트폴리오용)
> 작성일: 2026-11-28 · 버전 기준일: 2026-11-28 (npm, PyPI, nodejs.org 조회)

---

## 1. 프로젝트 개요

| 항목 | 내용 |
|---|---|
| 서비스 | 위에서 떨어뜨린 디저트끼리 부딪히면 합쳐져 더 큰 디저트가 되는 물리 퍼즐 게임 |
| 이름 | **Cakegame** (GitHub 저장소 `hyeonjim/Cakegame`) |
| 목적 | 풀스택 포트폴리오. 실사용 서비스가 아니므로 **기능은 단순하게, 구조는 현업 방식으로** |
| 핵심 기능 | ① 싱글 플레이 ② 카카오 로그인 / 비회원(닉네임) 로그인 ③ 최고 점수 랭킹 ④ 실시간 1:1 대전 |

### 독창성 원칙
"떨어뜨리고 합치는" 규칙은 장르(머지 드롭 퍼즐)로서 자유롭게 사용하되, 특정 원작의 **이름, 과일 그래픽, 화면 디자인은 사용하지 않는다.** 테마는 **케이크 재료에서 출발해 완성 케이크까지 만들어 가는 베이킹 과정**으로 한다.

| 단계 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 아이템 | 밀가루 | 달걀 | 버터 | 반죽 | 빵시트 | 생크림 | 컵케이크 | 조각케이크 | 원형 케이크 | 딸기케이크 | 2단케이크 |

- 떨어뜨릴 수 있는 아이템은 1~5단계(밀가루~빵시트) 중에서 무작위로 나온다.
- 2단케이크 두 개가 합쳐지면 사라지고 보너스 점수를 준다.

초기에는 Canvas 도형과 색으로 그리고, 이미지 에셋은 나중에 직접 제작하거나 라이선스가 명확한 것으로 교체한다.

---

## 2. 기술 스택과 버전

"호환 가능한 최신 버전"을 기준으로, 서로의 peer dependency와 엔진 요구사항이 맞는지 확인해 정했다.

### 프론트엔드
| 기술 | 버전 | 용도 |
|---|---|---|
| Node.js | **26 LTS** (26.13.x) | 빌드 환경 (로컬·Docker·CI 모두 26으로 통일) |
| React / React DOM | 19.3.x | UI |
| TypeScript | **6.0.3** | 타입 (아래 호환성 메모 참고) |
| Vite | 8.4.x | 개발 서버, 빌드 |
| @vitejs/plugin-react | 6.3.x | Vite React 플러그인 |
| React Router | 8.5.x | 라우팅 (라이브러리 모드) |
| TanStack Query | 5.108.x | 서버 데이터 조회·캐시 (랭킹, 내 정보) |
| Zustand | 5.1.x | 게임 UI 상태 (점수, 다음 디저트) |
| Tailwind CSS (+ @tailwindcss/vite) | 4.3.x | 스타일 |
| matter-js (+ @types/matter-js) | 0.20.x | 2D 물리 엔진 |
| Vitest | 5.1.x | 단위 테스트 |
| ESLint / typescript-eslint / Prettier | 10.16 / 8.74 / 3.10 | 린트, 포맷 |

### 백엔드
| 기술 | 버전 | 용도 |
|---|---|---|
| Python | **3.14** (3.14.10) | 런타임 |
| uv | 0.13.x | 패키지·가상환경·Python 버전 관리 |
| FastAPI | 0.165.x | REST API + WebSocket |
| Uvicorn (`[standard]`) | 0.54.x | ASGI 서버 |
| Pydantic / pydantic-settings | 2.14 / 2.16 | 요청 검증, 환경변수 설정 |
| SQLAlchemy (async) | 2.1.x | ORM |
| asyncpg | 0.32.x | PostgreSQL 비동기 드라이버 |
| Alembic | 1.20.x | DB 마이그레이션 |
| httpx | 0.29.x | 카카오 API 호출 |
| PyJWT | 2.15.x | JWT 발급·검증 |
| pytest / pytest-asyncio | 9.2 / 1.5 | 테스트 |
| Ruff | 0.17.x | 린트 + 포맷 |

### 인프라
| 기술 | 버전 | 용도 |
|---|---|---|
| Docker / Docker Compose | 29.x / v5.x | 컨테이너 |
| Nginx | **1.30 (stable)** | 정적 파일 서비스 + 리버스 프록시 + HTTPS |
| PostgreSQL | Supabase 프로젝트 버전에 맞춤 (로컬은 17) | DB |
| Ubuntu (EC2) | **26.04 LTS** | 서버 OS |
| Let's Encrypt (certbot) | 최신 | HTTPS 인증서 |
| GitHub Actions | - | CI/CD |
| AWS | EC2, ECR, IAM(OIDC), Budgets | 배포 |
| Supabase | Free | 운영 DB (서울 리전) |

### 호환성 메모 (버전을 일부러 낮춘 항목)
| 항목 | 최신 | 선택 | 이유 |
|---|---|---|---|
| TypeScript | 7.0.2 | **6.0.3** | typescript-eslint 8.74가 `typescript <6.1.0`만 지원 |
| openapi-typescript | 7.13.0 | **사용 안 함** | peer가 `typescript ^5.x`라 TS 6과 충돌. API 타입은 `shared/api/types.ts`에 직접 작성 |
| PostgreSQL | 19.0 | **Supabase와 동일 버전** | 운영 DB와 로컬 DB 버전을 맞추기 위해 |
| Nginx | 1.31 (mainline) | **1.30 (stable)** | 운영에는 stable 브랜치 |
| Python | 3.15 | **3.14** | 출시 후 1년 넘게 패치가 쌓인 안정 버전(3.14.10). 네이티브 확장 패키지(asyncpg, pydantic-core, SQLAlchemy, uvloop, httptools, websockets, watchfiles) 모두 3.14용 wheel 제공 확인. 버그 수정 지원 2027-10, 보안 지원 2030-10까지 |
| Node.js | 26 LTS | **26 LTS** | 24는 2026-10-20에 Active LTS가 끝나 보안 패치만 받는 유지보수 단계. 26은 2026-10-28부터 Active LTS(2029-04까지 지원). 운영에서는 빌드에만 쓰여 새 버전의 위험이 작음 |

---

## 3. 전체 아키텍처

```
                         ┌─────────────── GitHub ───────────────┐
  git push (main) ─────▶ │ Actions: 테스트 → 이미지 빌드         │
                         │          → ECR push → EC2 배포(SSH)   │
                         └───────────────────────┬──────────────┘
                                                 │ OIDC (액세스 키 없이 AWS 인증)
                                                 ▼
 [브라우저] ── HTTPS / WSS ──▶ ┌──── AWS EC2 (서울, Ubuntu 26.04) ────┐
                               │ Docker Compose                       │
                               │  ┌──────────────────────────────┐    │
                               │  │ web: Nginx 1.30              │    │
                               │  │  /        → React 빌드 파일   │    │
                               │  │  /api/*   → api:8000         │    │
                               │  │  /ws/*    → api:8000 (Upgrade)│    │
                               │  └──────────────┬───────────────┘    │
                               │  ┌──────────────▼───────────────┐    │
                               │  │ api: FastAPI (Uvicorn)       │    │
                               │  │  REST + WebSocket            │    │
                               │  │  매칭 대기열·대전 방 (메모리) │    │
                               │  └──────────────┬───────────────┘    │
                               └─────────────────┼────────────────────┘
                                                 ▼
                                   Supabase PostgreSQL (서울, Session pooler)
```

### 설계 결정
| 결정 | 이유 |
|---|---|
| 프론트와 백엔드를 **같은 도메인**에서 서비스 | CORS 설정이 필요 없고, 인증 쿠키가 WebSocket 연결에도 그대로 전달됨 |
| Nginx가 React 빌드 파일을 직접 서비스 | 프론트 이미지 = React 빌드 + Nginx. 컨테이너 2개로 끝남 |
| 물리 연산은 **클라이언트**, 서버는 **중계·판정** | Python으로 물리를 돌리면 무겁고, 이 규모에서는 불필요 |
| 매칭·대전 방은 **서버 메모리** | 서버 한 대 구성이라 Redis 없이 충분. 확장 시 Redis Pub/Sub로 전환 (9장) |
| 랭킹은 **PostgreSQL 인덱스** | 포트폴리오 규모에서 충분. 확장 시 Redis Sorted Set (9장) |
| 이미지 빌드는 **GitHub Actions**에서 | 1GB 메모리 EC2에서 빌드하지 않기 위해 |
| 이미지 저장소는 **ECR** | AWS 안에서 일관되게 관리, EC2는 IAM 역할로 키 없이 pull |

---

## 4. 폴더 구조

현업에서 흔히 쓰는 **모노레포 + 기능(feature) 단위** 구조. 이름만 보고 역할을 알 수 있게 짓는다.

```
Cakegame/
├── .github/
│   └── workflows/
│       ├── ci.yml                 # PR: 린트, 타입 검사, 테스트, 빌드
│       └── deploy.yml             # main push: 테스트 → ECR push → EC2 배포
│
├── frontend/                      # React + Vite
│   ├── public/                    # 파비콘, 정적 이미지
│   ├── src/
│   │   ├── app/                   # 앱 진입 구성
│   │   │   ├── App.tsx
│   │   │   ├── router.tsx         # 라우트 정의, 로그인 필요 페이지 보호
│   │   │   └── providers.tsx      # QueryClient 등 Provider 모음
│   │   ├── pages/                 # 라우트 1개 = 페이지 1개
│   │   │   ├── LoginPage.tsx      # 카카오 / 비회원 로그인
│   │   │   ├── LobbyPage.tsx      # 싱글, 대전, 랭킹 진입
│   │   │   ├── PlayPage.tsx       # 싱글 플레이
│   │   │   ├── BattlePage.tsx     # 매칭 대기 → 대전
│   │   │   ├── RankingPage.tsx
│   │   │   └── NotFoundPage.tsx
│   │   ├── features/              # 기능별 모듈
│   │   │   ├── auth/              # 로그인 API, useAuth, 로그인 버튼·폼
│   │   │   ├── game/
│   │   │   │   ├── engine/        # 순수 TS 게임 로직 (React 의존 없음, 테스트 대상)
│   │   │   │   │   ├── desserts.ts    # 11단계 디저트 정의 (크기, 점수, 색)
│   │   │   │   │   ├── physics.ts     # matter-js 월드 생성, 충돌·합체 처리
│   │   │   │   │   ├── rules.ts       # 점수 계산, 게임오버 판정
│   │   │   │   │   ├── rng.ts         # 시드 기반 난수 (대전 시 같은 순서 보장)
│   │   │   │   │   └── renderer.ts    # Canvas 2D 렌더링
│   │   │   │   ├── components/    # GameCanvas, NextDessert, ScoreBoard
│   │   │   │   └── store.ts       # Zustand: 점수, 다음 디저트, 상태
│   │   │   ├── battle/            # WebSocket 클라이언트, 메시지 타입, 상대 보드
│   │   │   └── ranking/           # 랭킹 API, 랭킹 표
│   │   ├── shared/                # 여러 기능이 같이 쓰는 것
│   │   │   ├── api/               # fetch 래퍼, API 응답 타입
│   │   │   ├── components/        # Button, Modal 등 공용 UI
│   │   │   └── utils/
│   │   ├── styles/index.css       # Tailwind 진입점
│   │   └── main.tsx
│   ├── nginx/default.conf         # 운영용 Nginx 설정 (정적 파일 + 프록시 + HTTPS)
│   ├── Dockerfile                 # 멀티 스테이지: node 빌드 → nginx 이미지
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts             # 개발 시 /api, /ws를 localhost:8000으로 프록시
│   ├── tsconfig.json
│   └── eslint.config.js
│
├── backend/                       # FastAPI
│   ├── app/
│   │   ├── main.py                # 앱 생성, 라우터 등록, lifespan
│   │   ├── core/
│   │   │   ├── config.py          # pydantic-settings 환경변수
│   │   │   ├── database.py        # async 엔진, 세션
│   │   │   └── security.py        # JWT 발급·검증, 쿠키 설정
│   │   ├── models/                # SQLAlchemy 모델 (DB 테이블)
│   │   │   ├── user.py
│   │   │   ├── game_session.py
│   │   │   └── battle_match.py
│   │   ├── schemas/               # Pydantic 요청·응답 모델
│   │   ├── api/
│   │   │   ├── deps.py            # get_db, get_current_user
│   │   │   └── routes/
│   │   │       ├── health.py
│   │   │       ├── auth.py
│   │   │       ├── users.py
│   │   │       ├── games.py
│   │   │       ├── rankings.py
│   │   │       └── battle_ws.py   # WebSocket 엔드포인트
│   │   └── services/              # 비즈니스 로직
│   │       ├── kakao_client.py    # 카카오 토큰·사용자 정보 요청
│   │       ├── auth_service.py
│   │       ├── game_service.py    # 점수 검증
│   │       ├── ranking_service.py
│   │       ├── matchmaking.py     # 매칭 대기열
│   │       └── battle_room.py     # 대전 방 상태, 승패 판정
│   ├── migrations/                # Alembic (env.py, versions/)
│   ├── tests/
│   ├── alembic.ini
│   ├── pyproject.toml
│   ├── uv.lock
│   ├── Dockerfile
│   └── .env.example
│
├── infra/
│   └── scripts/
│       ├── setup-ec2.sh           # EC2 최초 1회: Docker, 스왑, AWS CLI, certbot 설치
│       └── deploy.sh              # EC2에서 실행: ECR 로그인 → pull → 마이그레이션 → 재시작
│
├── docs/
│   └── PROJECT_PLAN.md            # 이 문서
│
├── compose.yaml                   # 로컬 개발: db(PostgreSQL) + api(핫 리로드)
├── compose.prod.yaml              # 운영(EC2): web(Nginx+React) + api
├── .editorconfig
├── .gitignore                     # .env, node_modules, .venv, dist 등
└── README.md                      # 소개, 아키텍처 그림, 실행 방법, 데모 링크
```

### 로컬 개발 방식
```
터미널 1:  docker compose up          # PostgreSQL + FastAPI (코드 변경 시 자동 재시작)
터미널 2:  cd frontend && npm run dev # Vite (http://localhost:5173)
```
Vite가 `/api`, `/ws` 요청을 `localhost:8000`으로 프록시하므로, 로컬에서도 운영과 같은 "같은 도메인" 구조로 동작한다.

---

## 5. 기능 설계

### 5-1. 인증

**공통 방식:** 로그인에 성공하면 서버가 JWT를 **httpOnly 쿠키**로 발급한다. 같은 도메인이라 REST 요청과 WebSocket 연결 모두 쿠키로 인증된다.

| 항목 | 결정 | 단순화한 부분 |
|---|---|---|
| 토큰 | Access Token 1개, 유효기간 7일, HS256 | Refresh Token은 쓰지 않음 |
| 쿠키 | `HttpOnly`, `Secure`(운영), `SameSite=Lax` | - |
| 닉네임 규칙 | 2~12자, 한글·영문·숫자, **전체 사용자 중 중복 불가** | 닉네임 변경 기능 없음 |

**카카오 로그인 흐름**
```
① [카카오로 시작] 클릭 → GET /api/auth/kakao/login
② 서버: state 값 생성(쿠키 저장) → 카카오 인가 페이지로 리다이렉트
③ 사용자 동의 → 카카오가 GET /api/auth/kakao/callback?code=...&state=... 호출
④ 서버: state 검증 → code로 토큰 발급 → 사용자 정보 조회
⑤ 카카오 ID로 사용자 조회, 없으면 생성 (카카오 닉네임 사용, 중복이면 숫자 4자리 덧붙임)
⑥ JWT 쿠키 발급 → 로비(/lobby)로 리다이렉트
```
- 동의 항목은 **닉네임(profile_nickname)** 하나만 사용한다. 이메일은 비즈니스 인증이 필요해 제외.

**비회원 로그인 흐름**
```
① 닉네임 입력 → POST /api/auth/guest { "nickname": "..." }
② 서버: 닉네임 검증·중복 확인 → provider='guest' 사용자 생성
③ JWT 쿠키 발급 (유효기간 7일)
```
- 쿠키가 사라지면 같은 비회원 계정으로 돌아갈 수 없다. 로그아웃할 때 화면에서 이 점을 안내한다.

### 5-2. 싱글 플레이와 랭킹

**점수 조작 방지 (간단 버전):** 점수를 아무 때나 보낼 수 없게, 서버가 게임 시작 시각을 기록한다.
```
① 게임 시작    POST /api/games            → { game_id }   (서버가 시작 시각 기록)
② 게임 종료    POST /api/games/{id}/finish { score, max_stage }
③ 서버 검증    - 이미 끝난 게임인지
               - 플레이 시간(서버 계산)에 비해 점수가 비정상적으로 높은지
               - max_stage가 1~11 범위인지
④ 통과하면 기록 저장, 최고 점수 갱신 시 users.best_score 업데이트
```

**랭킹 규칙**
- 사용자별 **최고 점수** 기준, 상위 100명 표시 + 내 순위
- 동점이면 **먼저 달성한 사람**이 위
- 카카오와 비회원 사용자를 함께 표시 (닉네임 옆에 구분 배지)
- 대전 점수는 랭킹에 넣지 않는다 (대전 전적은 프로필에 승/패로 표시)

### 5-3. 실시간 1:1 대전

| 항목 | 규칙 |
|---|---|
| 매칭 | 먼저 대기열에 들어온 두 명을 연결 (실력 기반 매칭 없음) |
| 공정성 | 서버가 **같은 시드**를 두 사람에게 줌 → 떨어지는 디저트 순서가 같음 |
| 시간 | 3초 카운트다운 후 **120초** |
| 승리 조건 | 상대가 먼저 넘치면 승리, 시간이 끝나면 점수가 높은 쪽 승리 |
| 연결 끊김 | 끊긴 쪽 패배 |
| 상대 화면 | 내 보드 상태를 초당 10번 서버로 보내고, 서버가 상대에게 전달 |

**WebSocket 메시지** (`/ws/battle`, JSON `{ "type": ..., "payload": ... }`)

| 방향 | type | 내용 |
|---|---|---|
| 클라이언트 → 서버 | `queue.join` / `queue.leave` | 매칭 대기열 참가·취소 |
| 클라이언트 → 서버 | `game.state` | 보드 스냅샷 `[[단계, x, y, 각도], ...]`, 현재 점수 |
| 클라이언트 → 서버 | `game.over` | 내 보드가 넘침 |
| 서버 → 클라이언트 | `match.found` | 상대 닉네임, 시드, 시작 시각 |
| 서버 → 클라이언트 | `opponent.state` | 상대 보드 스냅샷, 점수 |
| 서버 → 클라이언트 | `match.end` | 승자, 양쪽 최종 점수, 사유(넘침/시간 종료/연결 끊김) |
| 양방향 | `ping` / `pong` | 연결 유지 확인 |

---

## 6. DB 설계 (Supabase PostgreSQL)

```
users
├── id              BIGINT PK (identity)
├── provider        VARCHAR(10)   'kakao' | 'guest'
├── provider_id     VARCHAR(64)   카카오 회원번호 (비회원은 NULL)
├── nickname        VARCHAR(12)   UNIQUE (대소문자 무시)
├── best_score      INT           DEFAULT 0
├── best_score_at   TIMESTAMPTZ
├── wins / losses   INT           DEFAULT 0
├── created_at      TIMESTAMPTZ
└── last_login_at   TIMESTAMPTZ
    UNIQUE (provider, provider_id)
    INDEX  (best_score DESC, best_score_at ASC)   ← 랭킹 조회용

game_sessions                     싱글 플레이 기록
├── id              UUID PK
├── user_id         FK → users.id
├── started_at      TIMESTAMPTZ   서버 기록
├── finished_at     TIMESTAMPTZ   NULL이면 진행 중
├── score           INT
└── max_stage       SMALLINT

battle_matches                    대전 기록
├── id              UUID PK
├── player1_id / player2_id   FK → users.id
├── winner_id       FK → users.id
├── player1_score / player2_score  INT
├── end_reason      VARCHAR(16)   'overflow' | 'timeout' | 'disconnect'
├── started_at / ended_at     TIMESTAMPTZ
```

- 테이블은 모두 **Alembic 마이그레이션**으로 생성한다 (Supabase 대시보드에서 직접 만들지 않음).
- 마이그레이션에서 모든 테이블에 **RLS를 켠다** (정책 없음). Supabase 자동 REST API를 통한 외부 접근을 막고, FastAPI만 접근하게 한다.

---

## 7. API 목록

| 메서드 | 경로 | 인증 | 설명 |
|---|---|---|---|
| GET | `/api/health` | - | 상태 확인 (DB `SELECT 1` 포함) |
| GET | `/api/auth/kakao/login` | - | 카카오 인가 페이지로 리다이렉트 |
| GET | `/api/auth/kakao/callback` | - | 카카오 콜백 처리, 쿠키 발급 |
| POST | `/api/auth/guest` | - | 비회원 로그인 |
| POST | `/api/auth/logout` | ✅ | 쿠키 삭제 |
| GET | `/api/users/me` | ✅ | 내 정보 (닉네임, 최고 점수, 전적) |
| POST | `/api/games` | ✅ | 싱글 게임 시작 |
| POST | `/api/games/{id}/finish` | ✅ | 싱글 게임 종료, 점수 제출 |
| GET | `/api/rankings?limit=100` | - | 랭킹 목록 |
| GET | `/api/rankings/me` | ✅ | 내 순위 |
| WS | `/ws/battle` | ✅ | 매칭과 대전 |

FastAPI가 자동으로 만드는 API 문서(`/api/docs`)는 개발 환경에서만 연다.

---

## 8. 배포 설계 (AWS)

### 8-1. AWS 리소스 (리전: 서울 `ap-northeast-2`)
| 리소스 | 설정 |
|---|---|
| **Budgets** | 월 $1, $5 알림 (가장 먼저 설정) |
| **ECR** | 저장소 2개: `cakegame-web`, `cakegame-api` (ECR 저장소 이름은 소문자만 허용). 수명 주기 정책으로 최근 10개 이미지만 보관 |
| **IAM - GitHub OIDC** | GitHub Actions용 역할. 신뢰 조건을 **내 저장소의 main 브랜치**로 제한, 권한은 ECR push만 |
| **IAM - EC2 역할** | `AmazonEC2ContainerRegistryReadOnly` (EC2가 키 없이 ECR에서 pull) |
| **EC2** | Ubuntu 26.04 LTS, **t3.micro** (x86, 1GB), gp3 20GB, 스왑 2GB |
| **Elastic IP** | EC2에 고정 IP 연결 (도메인 연결용) |
| **보안 그룹** | 80, 443 전체 허용 / 22는 키 인증만 허용 (9장에서 SSM으로 닫는 방안) |

x86(t3)을 고른 이유: 로컬 PC와 GitHub Actions 기본 러너가 x86이라 ARM용 별도 빌드가 필요 없다.

### 8-2. CI/CD 파이프라인
```
ci.yml (PR 생성·수정 시)
  ├─ frontend: npm ci → lint → typecheck → vitest → build
  └─ backend : uv sync → ruff → pytest (PostgreSQL 서비스 컨테이너 사용)

deploy.yml (main에 push 시)
  ① ci와 같은 테스트
  ② OIDC로 AWS 인증 (액세스 키 저장 없음)
  ③ web, api 이미지 빌드 → 태그: 커밋 SHA → ECR push
  ④ SSH로 EC2 접속 → infra/scripts/deploy.sh 실행
       ECR 로그인 → 이미지 pull → alembic upgrade head → compose up -d
  ⑤ https://도메인/api/health 확인, 실패하면 이전 태그로 되돌림
```

### 8-3. 비밀값 관리
| 위치 | 저장하는 것 |
|---|---|
| GitHub Secrets | `AWS_ROLE_ARN`, `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY` |
| GitHub Variables | `AWS_REGION`, `ECR_REGISTRY` |
| EC2의 `/opt/cakegame/.env` | `DATABASE_URL`, `JWT_SECRET`, `KAKAO_CLIENT_ID`, `KAKAO_CLIENT_SECRET`, `KAKAO_REDIRECT_URI` |
| 저장소 | `.env.example`만 (값 없이 키 이름만) |

### 8-4. 도메인과 HTTPS
- 도메인: 가비아·Cloudflare 등에서 저렴한 도메인을 구매하거나, 무료 DuckDNS 서브도메인 사용
- 도메인의 A 레코드를 Elastic IP로 연결
- EC2에 certbot을 설치하고 webroot 방식으로 인증서 발급. 인증서 폴더를 Nginx 컨테이너에 읽기 전용으로 연결하고, 자동 갱신 후 Nginx를 reload

### 8-5. 비용
- AWS 신규 계정은 무료 플랜 크레딧으로 일정 기간 비용 없이 사용할 수 있다. **가입 시점의 조건을 직접 확인할 것.**
- 크레딧 소진 후 예상 비용: EC2 t3.micro + 공인 IPv4 + EBS 20GB ≈ **월 15달러 안팎**
- Supabase, GitHub Actions(공개 저장소), Let's Encrypt는 무료

---

## 9. 범위 밖 (확장 아이디어, README에 "다음 단계"로 기록)

| 아이디어 | 내용 | 면접 소재 |
|---|---|---|
| SSM Run Command 배포 | SSH 22번 포트를 닫고 AWS SSM으로 배포 | 공격 표면 축소 |
| Redis 도입 | 매칭·대전 방을 Redis Pub/Sub로, 랭킹을 Sorted Set으로 | 서버 여러 대로 수평 확장 |
| 주간 랭킹 | 기간별 랭킹 | 집계 쿼리, 인덱스 설계 |
| 리플레이 검증 | 입력 기록을 서버에서 재현해 점수 검증 | 결정론적 물리 엔진 |
| 무중단 배포 | Nginx Blue-Green | 배포 전략 |
| 모니터링 | Prometheus + Grafana, 또는 CloudWatch | 운영 관측성 |

---

## 10. 개발 단계

| 단계 | 할 일 | 완료 기준 |
|---|---|---|
| **0. 준비** | uv 설치, Node 26 LTS 설치(선택), GitHub 저장소 생성, 카카오 디벨로퍼스 앱 등록, Supabase 프로젝트 생성 | 각 서비스 키 확보 |
| **1. 뼈대** | 이 문서의 폴더 구조 생성, FE·BE 초기화, compose.yaml, ci.yml | 화면에서 `/api/health` 응답 확인, CI 통과 |
| **2. 싱글 게임** | 디저트 정의, 물리, 합체, 점수, 게임오버, 시드 난수 | 혼자서 한 판 끝까지 플레이 가능 |
| **3. 인증** | 비회원 로그인 → 카카오 로그인 | 두 방식으로 로그인, 새로고침해도 유지 |
| **4. 랭킹** | 게임 시작·종료 API, 점수 검증, 랭킹 페이지 | 점수가 랭킹에 반영 |
| **5. 대전** | WebSocket, 매칭, 대전 방, 상대 보드, 결과 저장 | 브라우저 두 개로 대전 완료 |
| **6. 배포** | AWS 리소스, compose.prod.yaml, Nginx, deploy.yml, 도메인·HTTPS | push 한 번으로 운영 반영 |
| **7. 마무리** | README(아키텍처 그림, 데모 GIF, 기술 선택 이유), 테스트 보강 | 포트폴리오 링크 공개 |

### 0단계에서 직접 준비할 것
- **uv**: 아직 설치되어 있지 않음 (로컬 Python은 3.11.9. uv가 3.14를 자동으로 내려받아 프로젝트에 사용)
- **Node.js**: 로컬 24.22 → **26 LTS로 업그레이드** (Docker 빌드 환경, CI와 맞추기 위해)
- **카카오 디벨로퍼스**: 앱 생성 → 카카오 로그인 활성화 → 동의 항목에서 닉네임 설정 → Redirect URI 등록
  - 로컬: `http://localhost:5173/api/auth/kakao/callback`
  - 운영: `https://<도메인>/api/auth/kakao/callback`
- **Supabase**: 리전 서울로 프로젝트 생성 → Session pooler 연결 주소 확보 → Postgres 버전 확인
- **GitHub**: 저장소 `hyeonjim/Cakegame` 생성 완료 (공개 저장소: Actions 무료, 포트폴리오 공개)
