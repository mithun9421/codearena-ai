import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContestsController } from './contests.controller';
import { ContestsService } from './contests.service';
import { ContestEntity } from './contest.entity';
import { ContestProblemEntity } from './contest-problem.entity';
import { ContestParticipantEntity } from './contest-participant.entity';
import { LeaderboardEntity } from './leaderboard.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ContestEntity,
      ContestProblemEntity,
      ContestParticipantEntity,
      LeaderboardEntity,
    ]),
  ],
  controllers: [ContestsController],
  providers: [ContestsService],
  exports: [ContestsService],
})
export class ContestsModule {}
