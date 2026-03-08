import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryColumn,
  CreateDateColumn,
} from 'typeorm';
import { ContestEntity } from './contest.entity';
import { UserEntity } from '../users/user.entity';

@Entity('contest_participants')
export class ContestParticipantEntity {
  @PrimaryColumn()
  contestId: string;

  @PrimaryColumn()
  userId: string;

  @ManyToOne(() => ContestEntity, (c) => c.participants, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'contestId' })
  contest: ContestEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @CreateDateColumn()
  joinedAt: Date;
}
