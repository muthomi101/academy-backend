import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    format: 'email',
    maxLength: 254,
    example: 'jane.trainee@example.com',
  })
  @IsEmail()
  @MaxLength(254)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;

  @ApiProperty({
    format: 'password',
    minLength: 12,
    maxLength: 128,
    example: 'example-password-123',
  })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password: string;
}
