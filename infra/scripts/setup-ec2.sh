#!/usr/bin/env bash
# EC2(Ubuntu 26.04) 최초 1회 설정: 스왑, Docker, AWS CLI, certbot, HTTPS 인증서
#
# 사용법 (EC2에 SSH로 접속한 뒤):
#   bash setup-ec2.sh <도메인> <인증서 알림용 이메일>
#
# 실행 전 확인:
#   - 도메인의 A 레코드가 이 서버의 Elastic IP를 가리키고 있어야 한다 (인증서 발급에 필요)
#   - 보안 그룹에서 80, 443 포트가 열려 있어야 한다
set -euo pipefail

DOMAIN="${1:?사용법: setup-ec2.sh <도메인> <이메일>}"
EMAIL="${2:?사용법: setup-ec2.sh <도메인> <이메일>}"
APP_DIR=/opt/dessertgame

echo "==> 1/5 스왑 2GB (메모리 1GB 인스턴스 보완)"
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "==> 2/5 Docker (공식 apt 저장소)"
if ! command -v docker >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y ca-certificates curl
  sudo install -m 0755 -d /etc/apt/keyrings
  sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  sudo chmod a+r /etc/apt/keyrings/docker.asc
  # shellcheck disable=SC1091
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo apt-get update
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  sudo usermod -aG docker "$USER"
fi

echo "==> 3/5 AWS CLI (ECR 로그인용. 인증은 EC2에 연결한 IAM 역할로 한다)"
command -v aws >/dev/null || sudo snap install aws-cli --classic

echo "==> 4/5 앱 폴더 ${APP_DIR}"
sudo mkdir -p "$APP_DIR"
sudo chown "$USER:$USER" "$APP_DIR"

echo "==> 5/5 Let's Encrypt 인증서"
command -v certbot >/dev/null || { sudo snap install --classic certbot; sudo ln -sf /snap/bin/certbot /usr/bin/certbot; }
# standalone 방식: 발급·갱신하는 몇 초 동안 web 컨테이너를 멈추고 certbot이 80번 포트를 직접 쓴다.
# 훅은 갱신 설정에 저장되어, 자동 갱신(snap의 타이머) 때도 똑같이 실행된다.
sudo certbot certonly --standalone \
  -d "$DOMAIN" -m "$EMAIL" --agree-tos --non-interactive \
  --pre-hook "cd ${APP_DIR} && docker compose stop web || true" \
  --post-hook "cd ${APP_DIR} && docker compose start web || true"

cat <<EOF

설정 완료. 다음 단계:
  1. ${APP_DIR}/.env 작성 (저장소의 infra/production.env.example 참고)
  2. Docker 그룹 권한을 적용하려면 SSH 접속을 끊었다가 다시 접속
  3. GitHub Actions 배포 실행 (main 에 push 또는 Actions 탭에서 수동 실행)
EOF
