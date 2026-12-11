import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const trimLowercaseString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class CreateUserDto {
  @ApiProperty({ minLength: 2, maxLength: 100, example: 'Jane Trainee' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  @Transform(trimString)
  name: string;

  @ApiProperty({
    format: 'email',
    maxLength: 254,
    example: 'jane.trainee@example.com',
  })
  @IsEmail()
  @MaxLength(254)
  @Transform(trimLowercaseString)
  email: string;

  @ApiProperty({
    format: 'password',
    minLength: 12,
    maxLength: 128,
    example: 'example-password-123',
    description: 'New accounts start inactive until a trainer activates them.',
  })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password: string;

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
}
