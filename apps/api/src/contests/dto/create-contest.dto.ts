import {
  IsString,
  IsDateString,
  IsBoolean,
  IsOptional,
  IsNumber,
  IsArray,
  IsUUID,
  MinLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ContestProblemDto {
  @ApiProperty()
  @IsUUID()
  problemId: string;

  @ApiPropertyOptional({ default: 100 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  points?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  order?: number;
}

export class CreateContestDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: '2026-03-15T09:00:00Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-03-15T11:00:00Z' })
  @IsDateString()
  endTime: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(2)
  @IsOptional()
  maxParticipants?: number;

  @ApiProperty({ type: [ContestProblemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContestProblemDto)
  problems: ContestProblemDto[];
}
