import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, FindOptionsWhere } from 'typeorm';
import { ProblemEntity } from './problem.entity';
import { TestCaseEntity } from './test-case.entity';
import { CreateProblemDto } from './dto/create-problem.dto';
import { ProblemQueryDto } from './dto/problem-query.dto';
import { UserEntity } from '../users/user.entity';
import { UserRole } from '@codearena/shared-types';

@Injectable()
export class ProblemsService {
  constructor(
    @InjectRepository(ProblemEntity)
    private readonly problemRepo: Repository<ProblemEntity>,
    @InjectRepository(TestCaseEntity)
    private readonly testCaseRepo: Repository<TestCaseEntity>,
  ) {}

  async create(dto: CreateProblemDto, user: UserEntity): Promise<ProblemEntity> {
    const slug = this.generateSlug(dto.title);

    const problem = this.problemRepo.create({
      title: dto.title,
      slug,
      description: dto.description,
      difficulty: dto.difficulty,
      tags: dto.tags || [],
      timeLimit: dto.timeLimit || 2000,
      memoryLimit: dto.memoryLimit || 256,
      createdBy: user.id,
    });

    const saved = await this.problemRepo.save(problem);

    // Create test cases
    if (dto.testCases?.length) {
      const testCases = dto.testCases.map((tc, idx) =>
        this.testCaseRepo.create({
          problemId: saved.id,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden || false,
          order: idx,
        }),
      );
      await this.testCaseRepo.save(testCases);
    }

    return this.findById(saved.id, user);
  }

  async findAll(query: ProblemQueryDto, user?: UserEntity) {
    const where: FindOptionsWhere<ProblemEntity> = { isActive: true };

    if (query.difficulty) where.difficulty = query.difficulty;
    if (query.search) where.title = ILike(`%${query.search}%`);
    if (query.tag) where.tags = query.tag as any; // postgres array contains

    const [data, total] = await this.problemRepo.findAndCount({
      where,
      order: { [query.sortBy || 'createdAt']: query.sortOrder || 'desc' },
      skip: ((query.page || 1) - 1) * (query.limit || 20),
      take: query.limit || 20,
      select: ['id', 'title', 'slug', 'difficulty', 'tags', 'submissionCount', 'acceptedCount', 'createdAt'],
    });

    return {
      data: data.map((p) => ({
        ...p,
        acceptanceRate:
          p.submissionCount > 0
            ? Math.round((p.acceptedCount / p.submissionCount) * 10000) / 100
            : 0,
      })),
      total,
      page: query.page || 1,
      limit: query.limit || 20,
      totalPages: Math.ceil(total / (query.limit || 20)),
    };
  }

  async findById(id: string, user?: UserEntity): Promise<ProblemEntity> {
    const problem = await this.problemRepo.findOne({
      where: { id, isActive: true },
      relations: ['testCases'],
    });

    if (!problem) throw new NotFoundException('Problem not found');

    // Hide hidden test cases for non-admins
    if (user?.role !== UserRole.ADMIN && user?.role !== UserRole.INSTRUCTOR) {
      problem.testCases = problem.testCases.filter((tc) => !tc.isHidden);
    }

    return problem;
  }

  async findBySlug(slug: string, user?: UserEntity): Promise<ProblemEntity> {
    const problem = await this.problemRepo.findOne({
      where: { slug, isActive: true },
      relations: ['testCases'],
    });

    if (!problem) throw new NotFoundException('Problem not found');

    if (user?.role !== UserRole.ADMIN && user?.role !== UserRole.INSTRUCTOR) {
      problem.testCases = problem.testCases.filter((tc) => !tc.isHidden);
    }

    return problem;
  }

  async getTestCasesForExecution(problemId: string): Promise<TestCaseEntity[]> {
    return this.testCaseRepo.find({
      where: { problemId },
      order: { order: 'ASC' },
    });
  }

  private generateSlug(title: string): string {
    return (
      title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim() +
      '-' +
      Date.now().toString(36)
    );
  }
}
