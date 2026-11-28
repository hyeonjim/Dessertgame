#!/usr/bin/env bash
# EC2에서 실행하는 배포 스크립트. GitHub Actions(deploy.yml)가 SSH로 호출한다.
#
# 사용법: bash deploy.sh <이미지 태그(커밋 SHA)>
#
# 순서: ECR 로그인 → 새 이미지 pull → DB 마이그레이션 → 컨테이너 교체 → 헬스체크
# 실패하면 이전 이미지 태그로 되돌린다. (DB 마이그레이션은 되돌리지 않음)
set -euo pipefail

NEW_TAG="${1:?사용법: deploy.sh <이미지 태그>}"
APP_DIR=/opt/dessertgame
cd "$APP_DIR"

[[ -f .env ]] || { echo ".env 가 없습니다. infra/production.env.example 을 참고해 만드세요." >&2; exit 1; }

# .env 를 source 하지 않고 필요한 값만 읽는다 (비밀번호의 특수문자 때문에 셸 해석이 깨지지 않도록)
read_env() { grep -E "^$1=" .env | tail -n1 | cut -d= -f2-; }
set_tag() { sed -i "s|^IMAGE_TAG=.*|IMAGE_TAG=$1|" .env; }

AWS_REGION="$(read_env AWS_REGION)"
ECR_REGISTRY="$(read_env ECR_REGISTRY)"
PREV_TAG="$(read_env IMAGE_TAG)"

rollback() {
  echo "!! 배포 실패" >&2
  if [[ -n "$PREV_TAG" ]]; then
    echo "!! 이전 버전(${PREV_TAG})으로 되돌립니다." >&2
    set_tag "$PREV_TAG"
    docker compose up -d --remove-orphans || true
  fi
  exit 1
}
trap rollback ERR

echo "==> ECR 로그인"
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$ECR_REGISTRY"

echo "==> 이미지 받기: ${NEW_TAG}"
set_tag "$NEW_TAG"
docker compose pull

echo "==> DB 마이그레이션"
docker compose run --rm --no-deps api alembic upgrade head

echo "==> 컨테이너 교체"
docker compose up -d --remove-orphans

echo "==> 헬스체크"
for _ in $(seq 1 20); do
  if docker compose exec -T api python -c \
    "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health', timeout=3)" \
    2>/dev/null; then
    trap - ERR
    echo "==> 배포 완료: ${NEW_TAG}"
    docker image prune -af --filter "until=168h" >/dev/null || true
    exit 0
  fi
  sleep 3
done

false  # 헬스체크 실패 → rollback
