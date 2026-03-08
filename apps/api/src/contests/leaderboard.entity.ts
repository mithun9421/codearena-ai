import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ContestEntity } from './contest.entity';
import { UserEntity } from '../users/user.entity';

@Entity('leaderboard')
export class LeaderboardEntity {
  @PrimaryColumn()
  contestId: string;

  @PrimaryColumn()
  userId: string;

  @ManyToOne(() => ContestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'contestId' })
  contest: ContestEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ default: 0 })
  score: number;

  @Column({ default: 0 })
  rank: number;

  @Column({ default: 0 })
  solvedCount: number;

  @Column({ default: 0 })
  totalTime: number; // seconds from contest start to last accepted submission

  @Column({ default: 0 })
  penalty: number; // wrong submission penalties

  @UpdateDateColumn()
  updatedAt: Date;
}
