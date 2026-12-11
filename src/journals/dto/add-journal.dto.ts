import {
  IsDateString,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class AddJournalDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  title: string;

  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  description: string;

  @IsOptional()
  @IsUrl(
    { require_protocol: true },
    { message: 'githubLink must be a valid URL' },
  )
  @MaxLength(2048)
  githubLink?: string;

  @IsOptional()
  @IsDateString()
  date?: string;
}
