# API Reference

Base URL (local): `http://localhost:3101/api/v1`
Interactive docs: `http://localhost:3101/api/docs` (Swagger UI)

All protected endpoints require:
```
Authorization: Bearer <accessToken>
```

---

## Authentication

### POST `/auth/signup`
Register a new user.

**Body**
```json
{
  "email": "user@example.com",
  "password": "SecurePass1",
  "name": "Jane Doe"
}
```
Password rules: min 8 chars, 1 uppercase, 1 lowercase, 1 number.

**Response `200`**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "expiresIn": 900
}
```

---

### POST `/auth/login`
```json
{ "email": "user@example.com", "password": "SecurePass1" }
```
**Response** — same shape as signup.

---

### POST `/auth/refresh`
```json
{ "refreshToken": "eyJ..." }
```
**Response** — new token pair.

---

### POST `/auth/logout` 🔒
Invalidates the stored refresh token. Returns `204 No Content`.

---

### GET `/auth/me` 🔒
Returns the current user profile (no password/refreshToken).

---

## Problems

### GET `/problems`
List problems with pagination and filters.

**Query params**

| Param | Type | Default |
|-------|------|---------|
| `page` | number | 1 |
| `limit` | number | 20 |
| `search` | string | — |
| `difficulty` | `easy\|medium\|hard` | — |
| `tag` | string | — |
| `sortBy` | string | `createdAt` |
| `sortOrder` | `asc\|desc` | `desc` |

**Response `200`**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Two Sum",
      "slug": "two-sum-abc123",
      "difficulty": "easy",
      "tags": ["Array", "Hash Table"],
      "submissionCount": 42,
      "acceptanceRate": 73.8
    }
  ],
  "total": 5,
  "page": 1,
  "limit": 20,
  "totalPages": 1
}
```

---

### GET `/problems/:id`
Get problem by UUID or slug. Hidden test cases are redacted for non-admin users.

---

### POST `/problems` 🔒 (admin / instructor)
Create a new problem.

```json
{
  "title": "Two Sum",
  "description": "<p>Given an array...</p>",
  "difficulty": "easy",
  "tags": ["Array", "Hash Table"],
  "timeLimit": 2000,
  "memoryLimit": 256,
  "testCases": [
    { "input": "2\n2 7 11 15\n9", "expectedOutput": "0 1", "isHidden": false },
    { "input": "2\n3 2 4\n6",     "expectedOutput": "1 2", "isHidden": true  }
  ]
}
```

---

## Submissions

### POST `/submissions` 🔒
Submit code for a problem.

```json
{
  "problemId": "uuid",
  "language": "python",
  "code": "def solution(): pass",
  "contestId": "uuid (optional)"
}
```

**Response `201`** — submission record with `status: "pending"`.
Real-time result arrives via WebSocket event `submission:update`.

Supported languages: `python` `javascript` `java` `c` `cpp`

---

### GET `/submissions/me` 🔒
My submission history. Query: `?page=1&limit=20`

---

### GET `/submissions/:id` 🔒
Single submission. Only accessible by the submitting user.

---

### GET `/submissions/problem/:problemId` 🔒
My submissions for a specific problem.

---

## Contests

### GET `/contests`
List public contests. Query: `?status=upcoming|active|ended&page=1&limit=20`

---

### GET `/contests/:id`
Contest details including problem list.

---

### POST `/contests` 🔒 (admin / instructor)
```json
{
  "title": "Weekly Contest #1",
  "description": "Optional description",
  "startTime": "2026-03-15T09:00:00Z",
  "endTime": "2026-03-15T11:00:00Z",
  "isPublic": true,
  "maxParticipants": 100,
  "problems": [
    { "problemId": "uuid", "points": 100, "order": 0 },
    { "problemId": "uuid", "points": 200, "order": 1 }
  ]
}
```

---

### POST `/contests/join` 🔒
```json
{ "contestId": "uuid" }
```
Returns `204 No Content`.

---

### GET `/contests/:id/leaderboard`
Public leaderboard sorted by score descending, then total time ascending.

```json
[
  { "rank": 1, "userId": "uuid", "userName": "Alice", "score": 300, "solvedCount": 2, "totalTime": 3420, "penalty": 0 }
]
```

---

## AI

### POST `/ai/hint` 🔒
Get a hint without revealing the full solution.

```json
{
  "problemId": "uuid",
  "code": "def solution(): pass",
  "language": "python"
}
```

**Response**
```json
{
  "hint": "Think about what data structure gives O(1) lookup...",
  "conceptualGuidance": "You need to find two numbers that sum to a target...",
  "optimizationSuggestion": "Your current approach is O(n²), consider a hash map"
}
```

---

### POST `/ai/evaluate` 🔒
Evaluate an algorithm approach description.

```json
{
  "problemDescription": "Find two numbers in an array that sum to target...",
  "studentApproach": "I will use two nested loops to check every pair"
}
```

**Response**
```json
{
  "isCorrect": true,
  "timeComplexity": "O(n²)",
  "spaceComplexity": "O(1)",
  "feedback": "Correct but inefficient. Works for small inputs.",
  "betterApproach": "Use a hash map to reduce to O(n)",
  "optimizations": ["Use HashMap for O(n) time", "Early exit on match"]
}
```

---

## WebSocket Events

Connect to `ws://localhost:3101` with Socket.io.

**Auth** — pass token on connect:
```js
io('http://localhost:3101', { auth: { token: accessToken } })
```

### Client → Server

| Event | Payload | Effect |
|-------|---------|--------|
| `join:contest` | `{ contestId }` | Join contest room for live updates |
| `leave:contest` | `{ contestId }` | Leave contest room |

### Server → Client

| Event | When | Payload |
|-------|------|---------|
| `submission:update` | Code execution finishes | `{ submissionId, status, runtime, testCasesPassed, testCasesTotal }` |
| `leaderboard:update` | Any accepted submission in a contest | `{ contestId, entries: [...] }` |
| `contest:timer` | Every 30s during active contest | `{ contestId, remainingSeconds }` |
| `contest:started` | Contest start time reached | `{ contestId }` |
| `contest:ended` | Contest end time reached | `{ contestId }` |

---

## Error Responses

All errors follow:
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Validation error |
| 401 | Missing or invalid token |
| 403 | Insufficient role |
| 404 | Resource not found |
| 409 | Conflict (e.g. email exists) |
| 429 | Rate limited |
| 500 | Internal server error |
