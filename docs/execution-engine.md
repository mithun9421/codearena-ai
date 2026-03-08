# Execution Engine

## Overview

Code runs inside ephemeral Docker containers that are created per-submission, executed, and immediately destroyed. No container is ever reused.

## Pipeline

```
Submission saved (status: PENDING)
        │
        ▼
Job pushed to Redis queue "code-execution"
        │
        ▼
Execution Worker (BullMQ consumer)
        │
        ├─ Update status → RUNNING
        ├─ Resolve language config
        ├─ Write code to temp dir on host
        │
        ├─ [Compiled languages only]
        │     Create container → compile → check exit code
        │     On failure → return COMPILATION_ERROR
        │
        ├─ For each test case:
        │     Create container
        │     Mount temp dir → /sandbox (read-write for compilation artifacts)
        │     Pipe test case input to stdin
        │     Race: output vs timeout
        │     Trim and compare stdout to expectedOutput
        │     Record: passed / runtime / output
        │
        ├─ Determine final status
        │     All passed          → ACCEPTED
        │     Output mismatch     → WRONG_ANSWER
        │     Timeout             → TIME_LIMIT_EXCEEDED
        │     Non-zero exit       → RUNTIME_ERROR
        │
        ├─ Update submission in DB
        ├─ Update problem stats (submissionCount, acceptedCount)
        └─ Publish result to Redis pub/sub → API → WebSocket → Browser
```

## Sandbox Security

Every container is created with:

| Constraint | Value | Purpose |
|------------|-------|---------|
| `--memory` | 256 MB | Prevent memory exhaustion |
| `--cpus` | 0.5 | Fair CPU sharing |
| `--network` | none | No outbound connections |
| `--pids-limit` | 50 | No fork bombs |
| `ulimit nofile` | 64 | Limit file descriptors |
| `ulimit fsize` | 10 MB | Limit output file size |
| User | `sandbox` (non-root) | No privilege escalation |
| Execution timeout | configurable (default 10 s) | Kill infinite loops |

## Language Configuration

| Language | Image | Compile command | Run command |
|----------|-------|-----------------|-------------|
| Python | `codearena-sandbox-python:latest` | — | `python3 -u solution.py` |
| JavaScript | `codearena-sandbox-node:latest` | — | `node --max-old-space-size=200 solution.js` |
| Java | `codearena-sandbox-java:latest` | `javac Solution.java` | `java -Xmx200m -cp . Solution` |
| C | `codearena-sandbox-c:latest` | `gcc -O2 -o solution solution.c` | `./solution` |
| C++ | `codearena-sandbox-cpp:latest` | `g++ -O2 -std=c++17 -o solution solution.cpp` | `./solution` |

## Building Sandbox Images

```bash
bash infra/scripts/build-sandboxes.sh
```

Images are Alpine-based and minimal (~50-200 MB each).

## Output Comparison

- `stdout` is trimmed of leading/trailing whitespace before comparison
- `stderr` is captured separately for error messages
- Output is capped at 64 KB to prevent memory issues from huge outputs

## Execution Status Codes

| Status | Trigger |
|--------|---------|
| `pending` | Job created, not yet picked up |
| `running` | Worker started processing |
| `accepted` | All test cases passed |
| `wrong_answer` | Output does not match expected |
| `time_limit_exceeded` | Container killed after timeout |
| `memory_limit_exceeded` | Container OOM-killed |
| `compilation_error` | Compile step returned non-zero exit |
| `runtime_error` | Process exited with non-zero after compile |
| `system_error` | Infrastructure failure (Docker unavailable, etc.) |

## Environment Variables (Worker)

| Variable | Default | Description |
|----------|---------|-------------|
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `POSTGRES_HOST` | `localhost` | Database host |
| `POSTGRES_DB` | `codearena` | Database name |
| `DOCKER_SOCKET` | `/var/run/docker.sock` | Docker daemon socket |
| `WORKER_CONCURRENCY` | `4` | Parallel jobs |
| `LOG_LEVEL` | `info` | pino log level |
