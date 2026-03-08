# CodeArena AI

A full-stack coding practice and contest platform — similar to LeetCode, optimized for low-cost infrastructure, AI-assisted learning, and classroom contest hosting.

## Features

- Practice coding problems with real multi-language execution
- Secure sandboxed code runner (Python, Java, C, C++, JavaScript)
- AI-powered hints and algorithm evaluation (OpenAI or local Ollama)
- Contest system with live leaderboards
- Real-time submission updates via WebSocket
- Prometheus + Grafana monitoring

---

## Port Convention

All CodeArena services run at **default + 100** to avoid collisions with other local projects.

| Service | Port | URL |
|---------|------|-----|
| Web (Next.js) | **3100** | http://localhost:3100 |
| API (NestJS) | **3101** | http://localhost:3101/api/v1 |
| Swagger Docs | **3101** | http://localhost:3101/api/docs |
| PostgreSQL | 5432 | localhost:5432 |
| Redis | 6379 | localhost:6379 |
| Ollama | 11434 | localhost:11434 |
| Prometheus | **9190** | docker-compose only |
| Grafana | **3200** | docker-compose only |

---

## Quick Start (Local Dev)

### Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9
- Docker (for sandbox execution)
- PostgreSQL 16
- Redis
- Ollama (optional, for local AI)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local   # only NEXT_PUBLIC_* vars apply
```

Edit `apps/api/.env` — minimum required:

```env
POSTGRES_PASSWORD=codearena_secret
JWT_SECRET=<random-string>
JWT_REFRESH_SECRET=<random-string>
```

### 3. Start infrastructure

```bash
# PostgreSQL
brew services start postgresql@16
# or: LC_ALL="en_US.UTF-8" postgres -D /opt/homebrew/var/postgresql@16 &

# Redis
/opt/homebrew/opt/redis/bin/redis-server /opt/homebrew/etc/redis.conf --daemonize yes

# Ollama (optional)
ollama serve &
```

### 4. Create database

```bash
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
psql postgres -c "CREATE USER codearena WITH PASSWORD 'codearena_secret';"
psql postgres -c "CREATE DATABASE codearena OWNER codearena;"
```

### 5. Build shared types

```bash
pnpm --filter @codearena/shared-types build
```

### 6. Build sandbox images

```bash
bash infra/scripts/build-sandboxes.sh
```

### 7. Start services

```bash
# Terminal 1 — API (port 3101)
node_modules/.bin/ts-node \
  --project apps/api/tsconfig.json \
  apps/api/src/main.ts

# Terminal 2 — Web (port 3100)
pnpm --filter @codearena/web exec next dev -p 3100

# Terminal 3 — Execution Worker
pnpm --filter @codearena/execution-worker dev
```

### 8. Seed sample data

```bash
pnpm --filter @codearena/api db:seed
```

Default admin: `admin@codearena.dev` / `Admin123!`

---

## Production (Docker Compose)

```bash
# Build all images
docker-compose build

# Start full stack
docker-compose up -d

# View logs
docker-compose logs -f api
```

See [docs/deployment.md](docs/deployment.md) for VPS deployment guide.

---

## Project Structure

```
codearena-ai/
├── apps/
│   ├── api/              NestJS backend
│   └── web/              Next.js 15 frontend
├── services/
│   └── execution-worker/ BullMQ + Docker code runner
├── packages/
│   └── shared-types/     TypeScript types shared across all apps
├── infra/
│   ├── docker/
│   │   ├── sandbox/      Language sandbox Dockerfiles
│   │   ├── nginx/        Reverse proxy config
│   │   └── monitoring/   Prometheus + Grafana config
│   └── scripts/          Setup and build scripts
├── docker-compose.yml
└── .env.example
```

---

## Documentation

| Doc | Description |
|-----|-------------|
| [docs/architecture.md](docs/architecture.md) | System design and data flow |
| [docs/api.md](docs/api.md) | API endpoints reference |
| [docs/execution-engine.md](docs/execution-engine.md) | Sandbox code execution |
| [docs/ai-system.md](docs/ai-system.md) | AI hints and evaluation |
| [docs/deployment.md](docs/deployment.md) | VPS deployment guide |
| [docs/development.md](docs/development.md) | Local dev workflow |
