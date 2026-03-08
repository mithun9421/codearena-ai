import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Language, SubmissionStatus } from '@codearena/shared-types';
import { UserEntity } from '../users/user.entity';
import { ProblemEntity } from '../problems/problem.entity';

@Entity('submissions')
export class SubmissionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column()
  problemId: string;

  @ManyToOne(() => ProblemEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'problemId' })
  problem: ProblemEntity;

  @Column({ type: 'varchar', nullable: true })
  contestId: string | null;

  @Column({ type: 'enum', enum: Language })
  language: Language;

  @Column({ type: 'text' })
  code: string;

  @Column({
    type: 'enum',
    enum: SubmissionStatus,
    default: SubmissionStatus.PENDING,
  })
  status: SubmissionStatus;

  @Column({ type: 'float', nullable: true })
  runtime: number | null;

  @Column({ type: 'float', nullable: true })
  memory: number | null;

  @Column({ type: 'text', nullable: true })
  errorMessage: string | null;

  @Column({ default: 0 })
  testCasesPassed: number;

  @Column({ default: 0 })
  testCasesTotal: number;

  @Column({ type: 'jsonb', nullable: true })
  testCaseResults: object | null;

  @CreateDateColumn()
  createdAt: Date;
}
