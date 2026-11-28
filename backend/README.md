# Dessertgame API

FastAPI 기반 백엔드입니다. REST API(`/api/*`)와 실시간 대전 WebSocket(`/ws/*`)을 제공합니다.

## 로컬 실행

저장소 최상단에서 PostgreSQL과 API를 함께 띄웁니다.

```bash
docker compose up
```

- API: http://localhost:8000/api/health
- API 문서(로컬 전용): http://localhost:8000/api/docs

## 자주 쓰는 명령 (uv 설치 시)

```bash
uv sync                                        # 의존성 설치
uv run pytest                                  # 테스트
uv run ruff check . && uv run ruff format .    # 린트, 포맷
uv run alembic revision --autogenerate -m "..." # 마이그레이션 생성
uv run alembic upgrade head                    # 마이그레이션 적용
```

uv 없이 Docker만으로도 실행할 수 있습니다.

```bash
docker compose run --rm api uv run pytest
```

## 폴더 구조

| 경로 | 역할 |
|---|---|
| `app/main.py` | 앱 생성, 라우터 등록 |
| `app/core/` | 설정, DB 연결, JWT·쿠키 |
| `app/models/` | SQLAlchemy 모델 (DB 테이블) |
| `app/schemas/` | Pydantic 요청·응답 모델 |
| `app/api/routes/` | 엔드포인트 |
| `app/services/` | 비즈니스 로직 |
| `migrations/` | Alembic 마이그레이션 |
| `tests/` | pytest |
