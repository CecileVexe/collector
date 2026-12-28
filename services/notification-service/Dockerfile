# syntax=docker/dockerfile:1

FROM node:24.22.3-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY packages/events/package.json packages/events/
COPY packages/service-kit/package.json packages/service-kit/
COPY services/notification-service/package.json services/notification-service/
RUN npm ci --ignore-scripts -w @collector/events -w @collector/service-kit -w @collector/notification-service
COPY packages/events packages/events
COPY packages/service-kit packages/service-kit
COPY services/notification-service services/notification-service
RUN npm run build -w @collector/events -w @collector/service-kit -w @collector/notification-service

FROM node:24.22.3-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY packages/events/package.json packages/events/
COPY packages/service-kit/package.json packages/service-kit/
COPY services/notification-service/package.json services/notification-service/
RUN apk upgrade --no-cache \
  && npm ci --ignore-scripts --omit=dev -w @collector/events -w @collector/service-kit -w @collector/notification-service \
  && npm cache clean --force \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /root/.npm
COPY --from=build /app/packages/events/dist packages/events/dist
COPY --from=build /app/packages/service-kit/dist packages/service-kit/dist
COPY --from=build /app/services/notification-service/dist services/notification-service/dist
COPY services/notification-service/migrations services/notification-service/migrations
COPY services/notification-service/seeds services/notification-service/seeds
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health/live || exit 1
CMD ["node", "services/notification-service/dist/main.js"]