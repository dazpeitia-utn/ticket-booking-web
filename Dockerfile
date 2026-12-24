FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Vite writes these values in the bundle, so changing one needs a new build.
ARG VITE_API_URL=http://localhost:8000
ARG VITE_CURRENCY=ARS
ARG VITE_PROMETHEUS_URL=http://localhost:9090
ARG VITE_KAFKA_UI_URL=http://localhost:8080
ARG VITE_ENABLE_LAB=false
RUN pnpm build

# Runs without root.
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 5173
HEALTHCHECK --interval=5s --timeout=3s --retries=5 CMD wget -qO /dev/null http://127.0.0.1:5173/
