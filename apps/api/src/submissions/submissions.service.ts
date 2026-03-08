import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { SubmissionEntity } from './submission.entity';
import { SubmitCodeDto } from './dto/submit-code.dto';
import { ProblemsService } from '../problems/problems.service';
import { UserEntity } from '../users/user.entity';
import { EXECUTION_QUEUE } from '../queues/queue.constants';
import { SubmissionStatus, ExecutionJob } from '@codearena/shared-types';

@Injectable()
export class SubmissionsService {
  constructor(
    @InjectRepository(SubmissionEntity)
    private readonly submissionRepo: Repository<SubmissionEntity>,
    @InjectQueue(EXECUTION_QUEUE)
    private readonly executionQueue: Queue,
    private readonly problemsService: ProblemsService,
  ) {}

  async submit(dto: SubmitCodeDto, user: UserEntity): Promise<SubmissionEntity> {
    // Verify problem exists
    const problem = await this.problemsService.findById(dto.problemId);

    // Create submission record
    const submission = this.submissionRepo.create({
      userId: user.id,
      problemId: dto.problemId,
      contestId: dto.contestId || null,
      language: dto.language,
      code: dto.code,
      status: SubmissionStatus.PENDING,
    });
    const saved = await this.submissionRepo.save(submission);

    // Get all test cases (including hidden)
    const testCases = await this.problemsService.getTestCasesForExecution(dto.problemId);

    // Enqueue execution job
    const job: ExecutionJob = {
      submissionId: saved.id,
      userId: user.id,
      problemId: dto.problemId,
      language: dto.language,
      code: dto.code,
      testCases: testCases.map((tc) => ({
        id: tc.id,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isHidden: tc.isHidden,
      })),
      timeLimit: problem.timeLimit,
      memoryLimit: problem.memoryLimit,
    };

    await this.executionQueue.add('execute', job, {
      attempts: 2,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 50,
    });

    return saved;
  }

  async findById(id: string, userId: string): Promise<SubmissionEntity> {
    const submission = await this.submissionRepo.findOne({
      where: { id, userId },
      relations: ['problem'],
    });
    if (!submission) throw new NotFoundException('Submission not found');
    return submission;
  }

  async findByUser(userId: string, page = 1, limit = 20) {
    const [data, total] = await this.submissionRepo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
      relations: ['problem'],
      select: {
        id: true,
        problemId: true,
        language: true,
        status: true,
        runtime: true,
        memory: true,
        testCasesPassed: true,
        testCasesTotal: true,
        createdAt: true,
        problem: { title: true, slug: true, difficulty: true } as any,
      },
    });

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findByProblem(problemId: string, userId: string, page = 1, limit = 20) {
    const [data, total] = await this.submissionRepo.findAndCount({
      where: { problemId, userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  // Called by execution worker via Redis pub/sub or direct update
  async updateStatus(submissionId: string, result: Partial<SubmissionEntity>): Promise<void> {
    await this.submissionRepo.update(submissionId, result);
  }
}
