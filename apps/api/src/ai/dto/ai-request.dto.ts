import { IsString, IsEnum, IsUUID, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Language } from '@codearena/shared-types';

export class AiHintDto {
  @ApiProperty()
  @IsUUID()
  problemId: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  code: string;

  @ApiProperty({ enum: Language })
  @IsEnum(Language)
  language: Language;
}

export class AiEvaluateDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  problemDescription: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  studentApproach: string;
}
