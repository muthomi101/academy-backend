import {
  IsDateString,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddJournalDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 150,
    example: 'Day 1: NestJS modules and providers',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  title: string;

  @ApiProperty({
    minLength: 10,
    maxLength: 5000,
    example:
      'Built my first module, wired the service, and tested the endpoint.',
  })
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  description: string;

  @ApiPropertyOptional({
    format: 'uri',
    maxLength: 2048,
    example: 'https://github.com/example/learning-journal',
  })
  @IsOptional()
  @IsUrl(
    { require_protocol: true },
    { message: 'githubLink must be a valid URL' },
  )
  @MaxLength(2048)
  githubLink?: string;

  @ApiPropertyOptional({
    description:
      'Journal date (ISO 8601). Optional — defaults to now. Future dates are rejected.',
    example: '2026-12-10',
  })
  @IsOptional()
  @IsDateString()
  date?: string;
}
