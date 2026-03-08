import { Injectable, OnModuleInit } from '@nestjs/common';
import * as promClient from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  private registry: promClient.Registry;

  // Counters
  submissionsTotal: promClient.Counter;
  submissionsByStatus: promClient.Counter;
  apiRequestsTotal: promClient.Counter;

  // Histograms
  submissionDuration: promClient.Histogram;
  apiRequestDuration: promClient.Histogram;

  // Gauges
  queueSize: promClient.Gauge;
  activeExecutions: promClient.Gauge;

  onModuleInit() {
    this.registry = new promClient.Registry();
    promClient.collectDefaultMetrics({ register: this.registry });

    this.submissionsTotal = new promClient.Counter({
      name: 'codearena_submissions_total',
      help: 'Total number of code submissions',
      labelNames: ['language'],
      registers: [this.registry],
    });

    this.submissionsByStatus = new promClient.Counter({
      name: 'codearena_submissions_by_status_total',
      help: 'Submissions grouped by result status',
      labelNames: ['status'],
      registers: [this.registry],
    });

    this.apiRequestsTotal = new promClient.Counter({
      name: 'codearena_api_requests_total',
      help: 'Total API requests',
      labelNames: ['method', 'path', 'status'],
      registers: [this.registry],
    });

    this.submissionDuration = new promClient.Histogram({
      name: 'codearena_submission_duration_seconds',
      help: 'End-to-end submission duration',
      buckets: [0.5, 1, 2, 5, 10, 30],
      registers: [this.registry],
    });

    this.apiRequestDuration = new promClient.Histogram({
      name: 'codearena_api_request_duration_seconds',
      help: 'API request latency',
      labelNames: ['method', 'path'],
      buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2],
      registers: [this.registry],
    });

    this.queueSize = new promClient.Gauge({
      name: 'codearena_execution_queue_size',
      help: 'Number of jobs in execution queue',
      registers: [this.registry],
    });

    this.activeExecutions = new promClient.Gauge({
      name: 'codearena_active_executions',
      help: 'Number of currently running code executions',
      registers: [this.registry],
    });
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}
