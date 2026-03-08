# AI System

## Overview

CodeArena AI includes two AI-powered features:

1. **Hints** — On-demand step-by-step guidance for a specific problem and the user's current code
2. **Algorithm Evaluation** — Analysis of submitted code for time/space complexity and style feedback

Both features support two AI providers, switchable via environment variable:

| Provider | Best for | Cost |
|----------|---------|------|
| OpenAI (GPT-4o-mini) | Cloud deployment, best quality | Pay-per-token |
| Ollama (local LLM) | Local dev, privacy, zero cost | Free (compute) |

---

## Configuration

In `apps/api/.env`:

```env
# Choose provider
AI_PROVIDER=ollama         # or: openai

# OpenAI (if AI_PROVIDER=openai)
OPENAI_API_KEY=sk-...

# Ollama (if AI_PROVIDER=ollama)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
```

The AI module (`apps/api/src/ai/`) reads `AI_PROVIDER` at startup and instantiates the correct client. No code changes needed to switch providers.

---

## Hint System

### Endpoint

```
POST /api/v1/ai/hint
Authorization: Bearer <token>
```

### Request

```json
{
  "problemId": "uuid",
  "code": "def two_sum(nums, target):\n    # user's current attempt",
  "language": "python"
}
```

### What it does

1. Fetches the problem description and constraints from the database
2. Sends a structured prompt to the AI provider with:
   - Problem title, description, and examples
   - User's current code
   - Language
3. Asks for one specific hint — not the full solution
4. Returns a concise hint string

### Response

```json
{
  "hint": "Consider using a hash map to store the complement of each number as you iterate. For each element nums[i], check if target - nums[i] already exists in your map before adding nums[i]."
}
```

### Prompt strategy

The system prompt instructs the model to:
- Give **one actionable hint**, not the full solution
- Be language-specific (suggest Python dict vs Java HashMap)
- Reference the user's actual code to make the hint relevant
- Keep the response under 150 words

---

## Algorithm Evaluation

### Endpoint

```
POST /api/v1/ai/evaluate
Authorization: Bearer <token>
```

### Request

```json
{
  "problemId": "uuid",
  "code": "def two_sum(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        complement = target - num\n        if complement in seen:\n            return [seen[complement], i]\n        seen[num] = i",
  "language": "python"
}
```

### What it does

1. Sends the code and problem context to the AI
2. Asks for structured analysis of:
   - Time complexity (Big-O)
   - Space complexity (Big-O)
   - Code quality observations
   - One suggestion for improvement (if any)

### Response

```json
{
  "timeComplexity": "O(n)",
  "spaceComplexity": "O(n)",
  "feedback": "Efficient single-pass hash map solution. The complement lookup is O(1) average case. Consider adding a type hint to the function signature for clarity. Edge cases like an empty list are handled implicitly by the for loop."
}
```

---

## Provider Details

### OpenAI

- Model: `gpt-4o-mini` (configurable)
- Client: official `openai` npm package
- Streaming: not used (full response returned)
- Timeout: 30 seconds

```ts
// apps/api/src/ai/providers/openai.provider.ts
const response = await openai.chat.completions.create({
  model: 'gpt-4o-mini',
  messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
  max_tokens: 300,
  temperature: 0.3,
});
```

### Ollama

- Model: `qwen2.5-coder:7b` (configurable via `OLLAMA_MODEL`)
- Client: HTTP fetch to `OLLAMA_BASE_URL`
- Endpoint: `POST /api/chat`
- Timeout: 60 seconds (local models are slower)

```ts
// apps/api/src/ai/providers/ollama.provider.ts
const response = await fetch(`${ollamaUrl}/api/chat`, {
  method: 'POST',
  body: JSON.stringify({
    model: ollamaModel,
    messages: [...],
    stream: false,
    options: { temperature: 0.3, num_predict: 300 },
  }),
});
```

---

## Supported Models

### Ollama models (local)

| Model | RAM needed | Quality | Speed |
|-------|-----------|---------|-------|
| `qwen2.5-coder:7b` | ~6 GB | Good | Medium |
| `codellama:7b` | ~6 GB | Good | Medium |
| `deepseek-coder:6.7b` | ~5 GB | Good | Medium |
| `llama3.2:3b` | ~3 GB | OK | Fast |

Pull a model:

```bash
ollama pull qwen2.5-coder:7b
```

Switch model without restart — just update `OLLAMA_MODEL` in `.env` and restart the API.

### OpenAI models

| Model | Cost | Quality |
|-------|------|---------|
| `gpt-4o-mini` | Low | Excellent |
| `gpt-4o` | Higher | Best |
| `gpt-3.5-turbo` | Lowest | Good |

---

## Rate Limiting

AI endpoints are rate-limited per user:

| Endpoint | Limit |
|----------|-------|
| `POST /ai/hint` | 10 requests / minute |
| `POST /ai/evaluate` | 5 requests / minute |

Exceeds the limit → `429 Too Many Requests`

---

## Error Handling

| Scenario | Response |
|----------|---------|
| AI provider unreachable | `503 Service Unavailable` |
| Problem not found | `404 Not Found` |
| Invalid language | `400 Bad Request` |
| Model timeout | `504 Gateway Timeout` |
| Rate limit exceeded | `429 Too Many Requests` |

---

## Adding a New AI Provider

1. Create `apps/api/src/ai/providers/YOUR_PROVIDER.provider.ts` implementing:

```ts
export interface AiProvider {
  getHint(problem: Problem, code: string, language: Language): Promise<string>;
  evaluate(problem: Problem, code: string, language: Language): Promise<EvaluationResult>;
}
```

2. Register it in `apps/api/src/ai/ai.module.ts` with a conditional based on `AI_PROVIDER` env var.

3. Add the new provider name to `apps/api/src/config/configuration.ts`.

---

## Privacy Notes

- **OpenAI**: Code and problem descriptions are sent to OpenAI's servers. Review [OpenAI's data policy](https://openai.com/policies/api-data-usage-policies) for enterprise/classroom use.
- **Ollama**: All data stays on your server. No external API calls. Preferred for privacy-sensitive deployments.
