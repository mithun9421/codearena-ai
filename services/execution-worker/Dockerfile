FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY services/execution-worker/package.json ./services/execution-worker/
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/shared-types/node_modules ./packages/shared-types/node_modules
COPY --from=deps /app/services/execution-worker/node_modules ./services/execution-worker/node_modules
COPY tsconfig.base.json ./
COPY packages/shared-types ./packages/shared-types
COPY services/execution-worker ./services/execution-worker

RUN pnpm --filter @codearena/shared-types build
RUN pnpm --filter @codearena/execution-worker build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Install Docker CLI for container management
RUN apk add --no-cache docker-cli

RUN addgroup -g 1001 -S nodejs && adduser -S worker -u 1001 -G nodejs
# Worker needs access to docker socket
RUN addgroup -g 999 docker 2>/dev/null || true && adduser worker docker 2>/dev/null || true

COPY --from=builder --chown=worker:nodejs /app/services/execution-worker/dist ./dist
COPY --from=builder --chown=worker:nodejs /app/services/execution-worker/node_modules ./node_modules
COPY --from=builder --chown=worker:nodejs /app/packages/shared-types/dist ./packages/shared-types/dist

USER worker

EXPOSE 9100

CMD ["node", "dist/index.js"]
