# syntax=docker/dockerfile:1

# ---------- 공통 ----------
FROM python:3.14-slim AS base
COPY --from=ghcr.io/astral-sh/uv:0.13.10 /uv /uvx /bin/
ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    # 가상환경을 /app 밖에 둔다. 개발 시 소스를 /app에 마운트해도 가려지지 않게 하기 위함.
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH="/opt/venv/bin:$PATH"
WORKDIR /app

# ---------- 개발: docker compose 에서 소스를 마운트해 핫 리로드 ----------
FROM base AS dev
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# ---------- 운영 ----------
FROM base AS prod
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
COPY app ./app
COPY migrations ./migrations
COPY alembic.ini ./
RUN useradd --system --uid 10001 app
USER app
EXPOSE 8000
# Render 가 정해 주는 PORT 로 실행한다. 무료 플랜에는 배포 전 명령이 없어 시작할 때 마이그레이션한다.
# Render 프록시 뒤에서 실행되므로 X-Forwarded-* 헤더를 신뢰한다.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
