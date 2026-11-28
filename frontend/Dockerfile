# syntax=docker/dockerfile:1

# ---------- 빌드: React 정적 파일 생성 ----------
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npm run build

# ---------- 운영: Nginx가 정적 파일 서비스 + /api, /ws 프록시 ----------
FROM nginx:1.30-alpine
COPY nginx/templates/ /etc/nginx/templates/
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80 443
