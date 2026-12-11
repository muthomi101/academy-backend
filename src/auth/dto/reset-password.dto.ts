import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPasswordDto {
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
    description: 'Phone number stored on the account, used to verify identity.',
    minLength: 7,
    maxLength: 30,
    example: '+254712345678',
  })
  @IsString()
  @MinLength(7)
  @MaxLength(30)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  phone: string;

  @ApiProperty({
    format: 'password',
    minLength: 12,
    maxLength: 128,
    example: 'new-example-password-456',
  })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  newPassword: string;
}
