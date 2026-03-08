import {
  IsString,
  IsEnum,
  IsArray,
  IsNumber,
  IsBoolean,
  IsOptional,
  MinLength,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Difficulty } from '@codearena/shared-types';

export class CreateTestCaseDto {
  @ApiProperty()
  @IsString()
  input: string;

  @ApiProperty()
  @IsString()
  expectedOutput: string;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  isHidden?: boolean;
}

export class CreateProblemDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  title: string;

  @ApiProperty()
  @IsString()
  @MinLength(20)
  description: string;

  @ApiProperty({ enum: Difficulty })
  @IsEnum(Difficulty)
  difficulty: Difficulty;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ default: 2000 })
  @IsNumber()
  @Min(500)
  @Max(30000)
  @IsOptional()
  timeLimit?: number;

  @ApiPropertyOptional({ default: 256 })
  @IsNumber()
  @Min(64)
  @Max(1024)
  @IsOptional()
  memoryLimit?: number;

  @ApiProperty({ type: [CreateTestCaseDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateTestCaseDto)
  testCases: CreateTestCaseDto[];
}
