# Development Guide

Step-by-step local development setup with exact commands in the correct order.

---

## Prerequisites

Install these before starting:

| Tool | Version | Install |
|------|---------|---------|
| Node.js | ≥ 20 | `brew install node` or [nvm](https://github.com/nvm-sh/nvm) |
| pnpm | ≥ 9 | `npm install -g pnpm` |
| Docker Desktop | latest | https://www.docker.com/products/docker-desktop/ |
| PostgreSQL | 16 | `brew install postgresql@16` |
| Redis | 7 | `brew install redis` |
| Ollama | latest | `brew install ollama` (optional, for local AI) |

---

## Step 1 — Start PostgreSQL

```bash
brew services start postgresql@16
```

Verify it's running:

```bash
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
psql postgres -c "SELECT version();"
```

If the CodeArena database doesn't exist yet, create it:

```bash
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
psql postgres -c "CREATE USER codearena WITH PASSWORD 'codearena_secret';"
psql postgres -c "CREATE DATABASE codearena OWNER codearena;"
```

---

## Step 2 — Start Redis

```bash
/opt/homebrew/opt/redis/bin/redis-server /opt/homebrew/etc/redis.conf --daemonize yes
```

Verify:

```bash
/opt/homebrew/opt/redis/bin/redis-cli ping
# Expected: PONG
```

To start Redis automatically on login:

```bash
brew services start redis
```

---

## Step 3 — Start Ollama (optional, for AI features)

```bash
ollama serve &
```

Pull the model if not already downloaded:

```bash
ollama pull qwen2.5-coder:7b
```

Verify:

```bash
curl http://localhost:11434/api/tags
```

> Skip this step if you're using OpenAI. Set `AI_PROVIDER=openai` and `OPENAI_API_KEY=sk-...` in `apps/api/.env`.

---

## Step 4 — Install dependencies

From the project root:

```bash
pnpm install
```

This installs all packages across the monorepo (api, web, execution-worker, shared-types) and compiles native addons (bcrypt).

---

## Step 5 — Configure environment

```bash
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local
```

Edit `apps/api/.env` — minimum required values:

```env
NODE_ENV=development
API_PORT=3101
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=codearena
POSTGRES_USER=codearena
POSTGRES_PASSWORD=codearena_secret
DATABASE_URL=postgresql://codearena:codearena_secret@localhost:5432/codearena
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=change-this-to-a-random-string
JWT_REFRESH_SECRET=change-this-to-another-random-string
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
FRONTEND_URL=http://localhost:3100
```

`apps/web/.env.local` only needs:

```env
NEXT_PUBLIC_API_URL=http://localhost:3101/api/v1
NEXT_PUBLIC_WS_URL=http://localhost:3101
```

---

## Step 6 — Build shared types

```bash
pnpm --filter @codearena/shared-types build
```

This must run before starting the API or web app, as both import from this package.

---

## Step 7 — Build sandbox Docker images

> Requires Docker Desktop to be running.

```bash
bash infra/scripts/build-sandboxes.sh
```

This builds 5 Alpine-based images (one per language). Takes ~2–5 minutes on first run. Subsequent runs are fast due to layer caching.

Verify images exist:

```bash
docker images | grep codearena-sandbox
```

Expected output:

```
codearena-sandbox-cpp     latest   ...
codearena-sandbox-c       latest   ...
codearena-sandbox-java    latest   ...
codearena-sandbox-node    latest   ...
codearena-sandbox-python  latest   ...
```

---

## Step 8 — Start the Execution Worker (Terminal 1)

```bash
pnpm --filter @codearena/execution-worker dev
```

The worker connects to Redis and waits for jobs. You should see:

```
Worker started, waiting for jobs...
```

---

## Step 9 — Start the API (Terminal 2)

```bash
node_modules/.bin/ts-node \
  --project apps/api/tsconfig.json \
  apps/api/src/main.ts
```

The API starts on port 3101. You should see:

```
[Nest] Application is running on: http://[::1]:3101
```

Verify:

```bash
curl http://localhost:3101/api/v1/metrics
```

Swagger docs are available at: http://localhost:3101/api/docs

---

## Step 10 — Start the Web App (Terminal 3)

```bash
pnpm --filter @codearena/web exec next dev -p 3100
```

The web app starts on port 3100. You should see:

```
▲ Next.js 15.x.x
- Local: http://localhost:3100
```

Open: http://localhost:3100

---

## Step 11 — Seed sample data

In a new terminal (or after the API is running):

```bash
pnpm --filter @codearena/api db:seed
```

This creates:
- Admin user: `admin@codearena.dev` / `Admin123!`
- Sample coding problems (Two Sum, Valid Parentheses, etc.)
- Sample test cases for each problem

---

## Full Startup Order Summary

```
1.  brew services start postgresql@16
2.  redis-server ... --daemonize yes          (or brew services start redis)
3.  ollama serve &                             (optional)
4.  pnpm install                               (first time only)
5.  pnpm --filter @codearena/shared-types build
6.  bash infra/scripts/build-sandboxes.sh     (first time only)
7.  [Terminal 1] pnpm --filter @codearena/execution-worker dev
8.  [Terminal 2] node_modules/.bin/ts-node --project apps/api/tsconfig.json apps/api/src/main.ts
9.  [Terminal 3] pnpm --filter @codearena/web exec next dev -p 3100
10. pnpm --filter @codearena/api db:seed       (first time only)
```

---

## Service URLs

| Service | URL |
|---------|-----|
| Web App | http://localhost:3100 |
| API | http://localhost:3101/api/v1 |
| Swagger | http://localhost:3101/api/docs |
| Ollama | http://localhost:11434 |

---

## Stopping Services

```bash
# Kill Node processes
pkill -f "ts-node"
pkill -f "next dev"
pkill -f "execution-worker"

# Stop Redis
/opt/homebrew/opt/redis/bin/redis-cli shutdown

# Stop PostgreSQL
brew services stop postgresql@16

# Stop Ollama
pkill ollama
```

---

## Common Issues

### API won't start — "database does not exist"

```bash
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
psql postgres -c "CREATE DATABASE codearena OWNER codearena;"
```

### API won't start — "Cannot find module '...bcrypt_lib.node'"

```bash
pnpm install   # re-runs native addon compilation
```

### Worker can't connect to Redis

```bash
redis-cli ping   # should return PONG
# If not running:
/opt/homebrew/opt/redis/bin/redis-server /opt/homebrew/etc/redis.conf --daemonize yes
```

### Docker images missing for sandbox

```bash
bash infra/scripts/build-sandboxes.sh
```

### Web shows "Cannot connect to API"

Check that the API is running on 3101 and `apps/web/.env.local` has the correct URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:3101/api/v1
```

### Port already in use

Check what's using the port:

```bash
lsof -i :3101   # API
lsof -i :3100   # Web
```

Kill the process by PID or use a different port.

---

## Development Tips

### Watching for changes

The API runs with `ts-node` which doesn't auto-reload. For hot reload during development:

```bash
# Install ts-node-dev (one time)
pnpm add -Dw ts-node-dev

# Start API with watch mode
node_modules/.bin/ts-node-dev \
  --respawn \
  --transpile-only \
  --project apps/api/tsconfig.json \
  apps/api/src/main.ts
```

### Inspecting the database

```bash
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
psql -U codearena -d codearena

# Useful queries:
\dt                          # list tables
SELECT * FROM problem;       # view problems
SELECT * FROM submission;    # view submissions
SELECT * FROM "user";        # view users
```

### Inspecting the Redis queue

```bash
redis-cli
KEYS *                        # all keys
LLEN bull:code-execution:wait # pending jobs
```

### Checking Ollama model

```bash
ollama list                   # installed models
ollama run qwen2.5-coder:7b   # test interactively
```
