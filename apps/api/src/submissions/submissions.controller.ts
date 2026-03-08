import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SubmissionsService } from './submissions.service';
import { SubmitCodeDto } from './dto/submit-code.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../users/user.entity';

@ApiTags('submissions')
@Controller('submissions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit code for a problem' })
  submit(@Body() dto: SubmitCodeDto, @CurrentUser() user: UserEntity) {
    return this.submissionsService.submit(dto, user);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user submissions' })
  mySubmissions(
    @CurrentUser() user: UserEntity,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.submissionsService.findByUser(user.id, +page, +limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get submission by ID' })
  findOne(@Param('id') id: string, @CurrentUser() user: UserEntity) {
    return this.submissionsService.findById(id, user.id);
  }

  @Get('problem/:problemId')
  @ApiOperation({ summary: 'Get my submissions for a problem' })
  byProblem(
    @Param('problemId') problemId: string,
    @CurrentUser() user: UserEntity,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.submissionsService.findByProblem(problemId, user.id, +page, +limit);
  }
}
