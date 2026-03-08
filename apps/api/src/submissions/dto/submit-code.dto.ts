import { IsEnum, IsString, IsUUID, IsOptional, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Language } from '@codearena/shared-types';

export class SubmitCodeDto {
  @ApiProperty()
  @IsUUID()
  problemId: string;

  @ApiProperty({ enum: Language })
  @IsEnum(Language)
  language: Language;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  code: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  contestId?: string;
}

export class RunCodeDto {
  @ApiProperty({ enum: Language })
  @IsEnum(Language)
  language: Language;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  code: string;

  @ApiProperty()
  @IsString()
  input: string;
}
