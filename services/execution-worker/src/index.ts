import 'dotenv/config';
import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { pino } from 'pino';
import { Pool } from 'pg';
import { ExecutionJob, ExecutionResult } from '@codearena/shared-types';
import { CodeExecutor } from './runners/code-executor';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const EXECUTION_QUEUE = 'code-execution';

// BullMQ connection options (plain object — avoids ioredis version conflicts)
const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
} as const;

// Separate ioredis client for pub/sub publishing
const redis = new IORedis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
});

// Postgres connection
const db = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'codearena',
  user: process.env.POSTGRES_USER || 'codearena',
  password: process.env.POSTGRES_PASSWORD || 'codearena_secret',
  max: 10,
});

const executor = new CodeExecutor(logger);

const worker = new Worker<ExecutionJob>(
  EXECUTION_QUEUE,
  async (job) => {
    const data = job.data;
    logger.info({ submissionId: data.submissionId, language: data.language }, 'Processing submission');

    // Mark as running
    await updateSubmission(data.submissionId, { status: 'running' });

    try {
      const result = await executor.execute(data);
      await saveResult(result);
      await publishResult(result);
      logger.info({ submissionId: data.submissionId, status: result.status }, 'Execution complete');
    } catch (err) {
      logger.error({ err, submissionId: data.submissionId }, 'Execution failed');
      await updateSubmission(data.submissionId, {
        status: 'system_error',
        errorMessage: 'Internal execution error',
      });
    }
  },
  {
    connection: redisConnection,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || '4'),
  },
);

async function updateSubmission(id: string, fields: Record<string, any>) {
  const setClauses = Object.keys(fields)
    .map((k, i) => `"${toSnakeCase(k)}" = $${i + 2}`)
    .join(', ');
  const values = Object.values(fields);

  await db.query(
    `UPDATE submissions SET ${setClauses} WHERE id = $1`,
    [id, ...values],
  );
}

async function saveResult(result: ExecutionResult) {
  await db.query(
    `UPDATE submissions
     SET status = $2, runtime = $3, memory = $4,
         error_message = $5, test_cases_passed = $6,
         test_cases_total = $7, test_case_results = $8
     WHERE id = $1`,
    [
      result.submissionId,
      result.status,
      result.runtime,
      result.memory,
      result.errorMessage,
      result.testCasesPassed,
      result.testCasesTotal,
      JSON.stringify(result.testCaseResults),
    ],
  );

  // Update problem stats
  await db.query(
    `UPDATE problems
     SET submission_count = submission_count + 1,
         accepted_count = accepted_count + CASE WHEN $2::text = 'accepted' THEN 1 ELSE 0 END
     WHERE id = (SELECT problem_id FROM submissions WHERE id = $1)`,
    [result.submissionId, result.status],
  );
}

async function publishResult(result: ExecutionResult) {
  // Publish to Redis pub/sub so the API can forward via WebSocket
  await redis.publish('submission:result', JSON.stringify(result));
}

function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

worker.on('completed', (job) => {
  logger.debug({ jobId: job.id }, 'Job completed');
});

worker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err }, 'Job failed');
});

logger.info(
  {
    queue: EXECUTION_QUEUE,
    concurrency: process.env.WORKER_CONCURRENCY || 4,
  },
  'Execution worker started',
);

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Shutting down worker...');
  await worker.close();
  redis.disconnect();
  await db.end();
  process.exit(0);
});
