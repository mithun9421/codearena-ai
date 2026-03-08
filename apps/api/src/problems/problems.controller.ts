import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProblemsService } from './problems.service';
import { CreateProblemDto } from './dto/create-problem.dto';
import { ProblemQueryDto } from './dto/problem-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../users/user.entity';
import { UserRole } from '@codearena/shared-types';

@ApiTags('problems')
@Controller('problems')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProblemsController {
  constructor(private readonly problemsService: ProblemsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new problem (admin/instructor only)' })
  create(@Body() dto: CreateProblemDto, @CurrentUser() user: UserEntity) {
    return this.problemsService.create(dto, user);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List problems with pagination and filters' })
  findAll(@Query() query: ProblemQueryDto, @CurrentUser() user?: UserEntity) {
    return this.problemsService.findAll(query, user);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get problem by ID or slug' })
  findOne(@Param('id') id: string, @CurrentUser() user?: UserEntity) {
    // Try slug first, then UUID
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (isUUID) return this.problemsService.findById(id, user);
    return this.problemsService.findBySlug(id, user);
  }
}
