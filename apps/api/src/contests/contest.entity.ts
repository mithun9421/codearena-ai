import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { ContestProblemEntity } from './contest-problem.entity';
import { ContestParticipantEntity } from './contest-participant.entity';

@Entity('contests')
export class ContestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column()
  creatorId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'creatorId' })
  creator: UserEntity;

  @Column({ type: 'timestamptz' })
  startTime: Date;

  @Column({ type: 'timestamptz' })
  endTime: Date;

  @Column({ default: true })
  isPublic: boolean;

  @Column({ type: 'int', nullable: true })
  maxParticipants: number | null;

  @OneToMany(() => ContestProblemEntity, (cp) => cp.contest, { cascade: true })
  problems: ContestProblemEntity[];

  @OneToMany(() => ContestParticipantEntity, (p) => p.contest)
  participants: ContestParticipantEntity[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
