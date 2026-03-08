import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryColumn,
} from 'typeorm';
import { ContestEntity } from './contest.entity';
import { ProblemEntity } from '../problems/problem.entity';

@Entity('contest_problems')
export class ContestProblemEntity {
  @PrimaryColumn()
  contestId: string;

  @PrimaryColumn()
  problemId: string;

  @ManyToOne(() => ContestEntity, (c) => c.problems, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'contestId' })
  contest: ContestEntity;

  @ManyToOne(() => ProblemEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'problemId' })
  problem: ProblemEntity;

  @Column({ default: 100 })
  points: number;

  @Column({ default: 0 })
  order: number;
}
