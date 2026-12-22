# Dockerfile: Builds and runs amogads (Next.js 16) with pnpm 11 on Node 22.
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.25.0 --activate

# Install dependencies first (cached until package.json or the lock file changes)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

# Build; NEXT_PUBLIC_* values are baked into the browser code at build time
COPY . .
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=4096
RUN sh -c 'pnpm build & pid=$!; while kill -0 $pid 2>/dev/null; do echo "next build still running..."; sleep 60; done; wait $pid'

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN corepack enable && corepack prepare pnpm@11.25.0 --activate
COPY --from=build /app ./
EXPOSE 3000
CMD ["pnpm", "start"]