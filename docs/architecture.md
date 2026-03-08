# Architecture

## Overview

CodeArena AI follows a **modular monolith** pattern — all modules live in a single NestJS application but are cleanly separated by domain, making future extraction to microservices straightforward.

```
┌─────────────────────────────────────────────────────────┐
│                      Browser                            │
│              Next.js 15  (port 3100)                    │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTP / WebSocket
                        ▼
┌─────────────────────────────────────────────────────────┐
│              NestJS API  (port 3101)                    │
│                                                         │
│  Auth │ Problems │ Submissions │ Contests │ AI          │
│                                                         │
│  Socket.io Gateway          Metrics (/metrics)          │
└──────┬────────────────────────────┬────────────────────┘
       │ TypeORM                    │ BullMQ
       ▼                            ▼
┌─────────────┐           ┌──────────────────┐
│ PostgreSQL  │           │      Redis        │
│  port 5432  │           │   port 6379       │
└─────────────┘           └────────┬─────────┘
                                   │ Queue
                                   ▼
                        ┌──────────────────────┐
                        │  Execution Worker    │
                        │                      │
                        │  BullMQ consumer     │
                        │  dockerode client    │
                        └──────────┬───────────┘
                                   │ docker run
                                   ▼
                        ┌──────────────────────┐
                        │  Sandbox Containers  │
                        │  python / node /     │
                        │  java / c / cpp      │
                        │  --network=none      │
                        │  --memory=256m       │
                        └──────────────────────┘
```

---

## Submission Flow

```
User submits code
      │
      ▼
POST /api/v1/submissions
      │
      ├─ Save submission (status: PENDING)
      ├─ Push job to Redis queue (code-execution)
      └─ Return submission ID immediately
                    │
                    ▼
          Execution Worker picks up job
                    │
                    ├─ Pull test cases from DB
                    ├─ Spin up language sandbox container
                    ├─ Mount code file into /sandbox
                    ├─ Run code against each test case
                    ├─ Compare output vs expected
                    └─ Update submission status in DB
                                │
                                ▼
                    Redis pub/sub publishes result
                                │
                                ▼
                    API receives and emits via Socket.io
                                │
                                ▼
                    Browser updates in real-time
```

---

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | Next.js + React | 15 / 19 |
| Styling | TailwindCSS | 3 |
| Editor | Monaco Editor | 4.6 |
| State | Zustand + React Query | 5 / 5 |
| Backend | NestJS | 10 |
| Language | TypeScript | 5.7 |
| Database | PostgreSQL | 16 |
| Cache/Queue | Redis | 7 |
| Queue lib | BullMQ | 5 |
| Auth | JWT + bcrypt | — |
| Realtime | Socket.io | 4 |
| ORM | TypeORM | 0.3 |
| Execution | Docker (dockerode) | — |
| AI | OpenAI API or Ollama | — |
| Monitoring | Prometheus + Grafana | — |
| Proxy | Nginx | alpine |
| Monorepo | pnpm workspaces + Turbo | 10 / 2 |

---

## Module Boundaries

### API modules (`apps/api/src/`)

| Module | Responsibility |
|--------|---------------|
| `auth` | JWT signup/login, refresh tokens, guards, decorators |
| `users` | User entity, profile data |
| `problems` | Problem CRUD, test case management, slug routing |
| `submissions` | Submit code, enqueue execution jobs, history |
| `contests` | Create/join contests, leaderboard tracking |
| `ai` | Hint generation and approach evaluation via LLM |
| `gateway` | Socket.io events for realtime updates |
| `common/metrics` | Prometheus metrics endpoint |

### Packages (`packages/`)

| Package | Responsibility |
|---------|---------------|
| `@codearena/shared-types` | All TypeScript interfaces, enums, DTOs shared across apps and services |

---

## Database Schema

```
users
  id uuid PK
  email varchar UNIQUE
  password varchar
  name varchar
  role enum(student, instructor, admin)
  rating decimal
  subscription enum(free, pro, enterprise)
  refreshToken varchar NULL
  createdAt / updatedAt

problems
  id uuid PK
  title varchar
  slug varchar UNIQUE
  description text
  difficulty enum(easy, medium, hard)
  tags text[]
  timeLimit int (ms)
  memoryLimit int (MB)
  isActive boolean
  createdBy uuid FK→users
  submissionCount / acceptedCount int

test_cases
  id uuid PK
  problemId uuid FK→problems
  input text
  expectedOutput text
  isHidden boolean
  order int

submissions
  id uuid PK
  userId uuid FK→users
  problemId uuid FK→problems
  contestId uuid NULL
  language enum(python, java, c, cpp, javascript)
  code text
  status enum(pending, running, accepted, wrong_answer, tle, mle, ce, re, system_error)
  runtime float NULL (ms)
  memory float NULL (MB)
  errorMessage text NULL
  testCasesPassed / testCasesTotal int
  testCaseResults jsonb NULL

contests
  id uuid PK
  title varchar
  description text NULL
  creatorId uuid FK→users
  startTime / endTime timestamptz
  isPublic boolean
  maxParticipants int NULL

contest_problems
  contestId + problemId PK
  points int
  order int

contest_participants
  contestId + userId PK
  joinedAt timestamp

leaderboard
  contestId + userId PK
  score / rank / solvedCount / totalTime / penalty int
```

---

## Scaling Strategy

The current single-server setup can scale horizontally with minimal changes:

1. **Execution workers** — run multiple instances, they all read from the same Redis queue (no code changes needed)
2. **API** — stateless, can run behind a load balancer; Socket.io needs Redis adapter for multi-instance (add `@socket.io/redis-adapter`)
3. **Database** — add read replicas for query-heavy traffic
4. **Sandboxes** — move to a dedicated execution cluster by pointing the worker at a remote Docker host

Future microservice extraction order (if ever needed):
1. Execution Worker → already a separate service
2. AI Service → isolate the `ai` module with its own queue
3. Contest Service → extract contests + leaderboard
