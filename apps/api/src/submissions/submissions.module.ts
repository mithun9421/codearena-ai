import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';
import { SubmissionEntity } from './submission.entity';
import { ProblemsModule } from '../problems/problems.module';
import { EXECUTION_QUEUE } from '../queues/queue.constants';

@Module({
  imports: [
    TypeOrmModule.forFeature([SubmissionEntity]),
    BullModule.registerQueue({ name: EXECUTION_QUEUE }),
    ProblemsModule,
  ],
  controllers: [SubmissionsController],
  providers: [SubmissionsService],
  exports: [SubmissionsService],
})
export class SubmissionsModule {}
