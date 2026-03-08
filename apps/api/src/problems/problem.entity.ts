import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Difficulty } from '@codearena/shared-types';
import { UserEntity } from '../users/user.entity';
import { TestCaseEntity } from './test-case.entity';

@Entity('problems')
export class ProblemEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column({ unique: true, length: 300 })
  slug: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'enum', enum: Difficulty, default: Difficulty.EASY })
  difficulty: Difficulty;

  @Column({ type: 'text', array: true, default: [] })
  tags: string[];

  @Column({ default: 2000 })
  timeLimit: number; // ms

  @Column({ default: 256 })
  memoryLimit: number; // MB

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'varchar', nullable: true })
  createdBy: string;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdBy' })
  creator: UserEntity;

  @OneToMany(() => TestCaseEntity, (tc) => tc.problem, { cascade: true })
  testCases: TestCaseEntity[];

  @Column({ default: 0 })
  submissionCount: number;

  @Column({ default: 0 })
  acceptedCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  get acceptanceRate(): number {
    if (this.submissionCount === 0) return 0;
    return Math.round((this.acceptedCount / this.submissionCount) * 100 * 100) / 100;
  }
}
