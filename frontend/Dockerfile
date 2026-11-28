# syntax=docker/dockerfile:1

# ---------- 빌드: React 정적 파일 생성 ----------
FROM node:26-alpine AS build
WORKDIR /app
# Node 25부터 corepack이 기본으로 들어 있지 않아 설치한다. pnpm 버전은 package.json 의 packageManager 를 따른다.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack && corepack enable
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# ---------- 운영: Nginx가 정적 파일 서비스 + /api, /ws 프록시 ----------
FROM nginx:1.30-alpine
COPY nginx/templates/ /etc/nginx/templates/
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80 443
