import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ContestsService } from './contests.service';
import { CreateContestDto } from './dto/create-contest.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../users/user.entity';
import { UserRole, ContestStatus } from '@codearena/shared-types';

@ApiTags('contests')
@Controller('contests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ContestsController {
  constructor(private readonly contestsService: ContestsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a contest' })
  create(@Body() dto: CreateContestDto, @CurrentUser() user: UserEntity) {
    return this.contestsService.create(dto, user);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all public contests' })
  findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('status') status?: ContestStatus,
  ) {
    return this.contestsService.findAll(+page, +limit, status);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get contest details' })
  findOne(@Param('id') id: string) {
    return this.contestsService.findById(id);
  }

  @Post('join')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Join a contest' })
  join(@Body('contestId') contestId: string, @CurrentUser() user: UserEntity) {
    return this.contestsService.join(contestId, user);
  }

  @Public()
  @Get(':id/leaderboard')
  @ApiOperation({ summary: 'Get contest leaderboard' })
  leaderboard(@Param('id') id: string) {
    return this.contestsService.getLeaderboard(id);
  }
}
