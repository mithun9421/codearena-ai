import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProblemsController } from './problems.controller';
import { ProblemsService } from './problems.service';
import { ProblemEntity } from './problem.entity';
import { TestCaseEntity } from './test-case.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ProblemEntity, TestCaseEntity])],
  controllers: [ProblemsController],
  providers: [ProblemsService],
  exports: [ProblemsService],
})
export class ProblemsModule {}
