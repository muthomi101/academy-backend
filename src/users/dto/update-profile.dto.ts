import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const trimStringArray = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value)
    ? value.map((item: unknown) =>
        typeof item === 'string' ? item.trim() : item,
      )
    : value;

export class UpdateProfileDto {
  @ApiPropertyOptional({
    minLength: 7,
    maxLength: 30,
    example: '+254712345678',
  })
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(30)
  @Transform(trimString)
  phone?: string;

  @ApiPropertyOptional({
    maxLength: 200,
    example: 'University of Nairobi',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trimString)
  institution?: string;

  @ApiPropertyOptional({ maxLength: 50, example: 'SCT221-0001/2022' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  admNo?: string;

  @ApiPropertyOptional({
    type: [String],
    maxLength: 100,
    example: ['TypeScript', 'NestJS', 'MongoDB'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  @Transform(trimStringArray)
  skills?: string[];

  @ApiPropertyOptional({
    type: [String],
    maxLength: 150,
    example: ['Academy Journal API'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(150, { each: true })
  @Transform(trimStringArray)
  projects?: string[];
}
