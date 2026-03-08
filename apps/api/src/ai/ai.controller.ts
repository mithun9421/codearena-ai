import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { AiHintDto, AiEvaluateDto } from './dto/ai-request.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ProblemsService } from '../problems/problems.service';

@ApiTags('ai')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly problemsService: ProblemsService,
  ) {}

  @Post('hint')
  @ApiOperation({ summary: 'Get AI hint for current code without revealing solution' })
  async hint(@Body() dto: AiHintDto) {
    const problem = await this.problemsService.findById(dto.problemId);
    return this.aiService.generateHint(problem.description, dto.code, dto.language);
  }

  @Post('evaluate')
  @ApiOperation({ summary: 'Evaluate algorithm approach correctness and complexity' })
  evaluate(@Body() dto: AiEvaluateDto) {
    return this.aiService.evaluateApproach(dto.problemDescription, dto.studentApproach);
  }
}
