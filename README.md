# 🎂 Dessertgame

밀가루, 달걀, 버터 같은 재료를 떨어뜨리고, 같은 재료끼리 합쳐 **2단케이크**까지 완성하는 물리 퍼즐 웹게임입니다.
혼자 최고 점수에 도전하거나, 같은 재료 순서를 받은 상대와 **실시간 1:1 대전**을 할 수 있습니다.

> 풀스택 포트폴리오 프로젝트입니다. (개발 중)

## 합체 단계

밀가루 → 달걀 → 버터 → 반죽 → 빵시트 → 생크림 → 컵케이크 → 조각케이크 → 원형 케이크 → 딸기케이크 → 2단케이크

## 기술 스택

| 영역 | 기술 |
|---|---|
| 프론트엔드 | React 19, TypeScript 6, Vite 8, React Router 8, TanStack Query 5, Zustand 5, Tailwind CSS 4, matter-js |
| 백엔드 | Python 3.14, FastAPI, WebSocket, SQLAlchemy 2 (async), Alembic, Pydantic 2, uv |
| DB | PostgreSQL (Supabase) |
| 인프라 | Docker Compose, Nginx, AWS EC2 · ECR · IAM(OIDC), Let's Encrypt |
| CI/CD | GitHub Actions |
| 테스트 | Vitest, pytest |

## 아키텍처

```
브라우저 ── HTTPS / WSS ──▶ AWS EC2 (Docker Compose)
                              ├─ web : Nginx  ─ React 정적 파일, /api·/ws 프록시
                              └─ api : FastAPI ─ REST API, 실시간 대전 WebSocket
                                          │
                                          ▼
                                 Supabase PostgreSQL

GitHub push ─▶ GitHub Actions ─▶ 테스트 → 이미지 빌드 → ECR → EC2 배포
```

프론트엔드와 백엔드를 같은 도메인에서 서비스해 CORS 없이 동작하고, 인증 쿠키가 WebSocket 연결에도 그대로 사용됩니다.

## 폴더 구조

```
.
├── frontend/          React 앱 (+ 운영용 Nginx 설정)
├── backend/           FastAPI 앱 (+ Alembic 마이그레이션)
├── infra/             EC2 설정·배포 스크립트, 운영 환경변수 예시
├── .github/workflows/ CI(테스트), Deploy(빌드·배포)
├── compose.yaml       로컬 개발용 (PostgreSQL + API)
└── compose.prod.yaml  운영(EC2)용 (Nginx + API)
```

## 로컬 실행

필요한 도구: Docker Desktop, Node.js 26 LTS

```bash
# 1) PostgreSQL + API (http://localhost:8000)
docker compose up

# 2) 다른 터미널에서 프론트엔드 (http://localhost:5173)
cd frontend
pnpm install
pnpm dev
```

http://localhost:5173/api/health 가 `{"status":"ok","database":"ok"}` 를 돌려주면 프론트엔드 → API → DB 연결이 모두 된 것입니다.

### 테스트

```bash
cd frontend && pnpm test                # 프론트엔드
docker compose run --rm api pytest      # 백엔드
```

## 개발 단계

- [x] 1. 프로젝트 뼈대 (폴더 구조, Docker, CI/CD)
- [ ] 2. 싱글 게임 (물리, 합체, 점수)
- [ ] 3. 인증 (카카오 로그인, 비회원 로그인)
- [ ] 4. 랭킹
- [ ] 5. 실시간 1:1 대전
- [ ] 6. AWS 배포
