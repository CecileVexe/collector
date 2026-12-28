# syntax=docker/dockerfile:1

FROM node:24.22.3-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY packages/web-kit/package.json packages/web-kit/
COPY apps/back-office/package.json apps/back-office/
RUN npm ci --ignore-scripts -w @collector/web-kit -w @collector/back-office
COPY packages/web-kit packages/web-kit
COPY apps/back-office apps/back-office
RUN npm run build -w @collector/back-office

FROM nginxinc/nginx-unprivileged:1.29.8-alpine AS runtime
USER root
RUN apk upgrade --no-cache
USER 101
COPY apps/back-office/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/back-office/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/ || exit 1
