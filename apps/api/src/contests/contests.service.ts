import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, LessThan, Between } from 'typeorm';
import { ContestEntity } from './contest.entity';
import { ContestProblemEntity } from './contest-problem.entity';
import { ContestParticipantEntity } from './contest-participant.entity';
import { LeaderboardEntity } from './leaderboard.entity';
import { CreateContestDto } from './dto/create-contest.dto';
import { UserEntity } from '../users/user.entity';
import { ContestStatus, LeaderboardEntry } from '@codearena/shared-types';

@Injectable()
export class ContestsService {
  constructor(
    @InjectRepository(ContestEntity)
    private readonly contestRepo: Repository<ContestEntity>,
    @InjectRepository(ContestProblemEntity)
    private readonly contestProblemRepo: Repository<ContestProblemEntity>,
    @InjectRepository(ContestParticipantEntity)
    private readonly participantRepo: Repository<ContestParticipantEntity>,
    @InjectRepository(LeaderboardEntity)
    private readonly leaderboardRepo: Repository<LeaderboardEntity>,
  ) {}

  async create(dto: CreateContestDto, user: UserEntity): Promise<ContestEntity> {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (end <= start) {
      throw new BadRequestException('End time must be after start time');
    }

    const contest = this.contestRepo.create({
      title: dto.title,
      description: dto.description || null,
      creatorId: user.id,
      startTime: start,
      endTime: end,
      isPublic: dto.isPublic ?? true,
      maxParticipants: dto.maxParticipants || null,
    });

    const saved = await this.contestRepo.save(contest);

    // Add problems
    if (dto.problems?.length) {
      const contestProblems = dto.problems.map((p) =>
        this.contestProblemRepo.create({
          contestId: saved.id,
          problemId: p.problemId,
          points: p.points || 100,
          order: p.order || 0,
        }),
      );
      await this.contestProblemRepo.save(contestProblems);
    }

    return this.findById(saved.id);
  }

  async findAll(page = 1, limit = 20, status?: ContestStatus) {
    const now = new Date();
    let where: any = { isPublic: true };

    if (status === ContestStatus.UPCOMING) {
      where.startTime = MoreThan(now);
    } else if (status === ContestStatus.ACTIVE) {
      where = { isPublic: true, startTime: LessThan(now), endTime: MoreThan(now) };
    } else if (status === ContestStatus.ENDED) {
      where.endTime = LessThan(now);
    }

    const [data, total] = await this.contestRepo.findAndCount({
      where,
      order: { startTime: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: data.map((c) => ({ ...c, status: this.getStatus(c) })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<ContestEntity & { status: ContestStatus }> {
    const contest = await this.contestRepo.findOne({
      where: { id },
      relations: ['problems', 'problems.problem'],
    });
    if (!contest) throw new NotFoundException('Contest not found');

    return { ...contest, status: this.getStatus(contest) };
  }

  async join(contestId: string, user: UserEntity): Promise<void> {
    const contest = await this.contestRepo.findOne({ where: { id: contestId } });
    if (!contest) throw new NotFoundException('Contest not found');

    const now = new Date();
    if (now > contest.endTime) {
      throw new BadRequestException('Contest has ended');
    }

    const existing = await this.participantRepo.findOne({
      where: { contestId, userId: user.id },
    });
    if (existing) throw new ConflictException('Already joined this contest');

    if (contest.maxParticipants) {
      const count = await this.participantRepo.count({ where: { contestId } });
      if (count >= contest.maxParticipants) {
        throw new BadRequestException('Contest is full');
      }
    }

    await this.participantRepo.save(
      this.participantRepo.create({ contestId, userId: user.id }),
    );

    // Initialize leaderboard entry
    await this.leaderboardRepo.save(
      this.leaderboardRepo.create({
        contestId,
        userId: user.id,
        score: 0,
        rank: 0,
        solvedCount: 0,
        totalTime: 0,
        penalty: 0,
      }),
    );
  }

  async getLeaderboard(contestId: string): Promise<LeaderboardEntry[]> {
    const entries = await this.leaderboardRepo.find({
      where: { contestId },
      relations: ['user'],
      order: { score: 'DESC', totalTime: 'ASC' },
    });

    return entries.map((e, idx) => ({
      rank: idx + 1,
      userId: e.userId,
      userName: e.user?.name || 'Unknown',
      score: e.score,
      solvedCount: e.solvedCount,
      totalTime: e.totalTime,
      penalty: e.penalty,
    }));
  }

  async updateLeaderboard(
    contestId: string,
    userId: string,
    score: number,
    solvedCount: number,
    totalTime: number,
    penalty: number,
  ): Promise<void> {
    await this.leaderboardRepo.upsert(
      { contestId, userId, score, solvedCount, totalTime, penalty },
      ['contestId', 'userId'],
    );

    // Recalculate ranks
    const all = await this.leaderboardRepo.find({
      where: { contestId },
      order: { score: 'DESC', totalTime: 'ASC' },
    });

    await Promise.all(
      all.map((entry, idx) =>
        this.leaderboardRepo.update(
          { contestId: entry.contestId, userId: entry.userId },
          { rank: idx + 1 },
        ),
      ),
    );
  }

  private getStatus(contest: ContestEntity): ContestStatus {
    const now = new Date();
    if (now < contest.startTime) return ContestStatus.UPCOMING;
    if (now > contest.endTime) return ContestStatus.ENDED;
    return ContestStatus.ACTIVE;
  }
}
