import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../schemas/user.schema';

/** A user as returned by the API. The password hash is never included. */
export class UserResponseDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  _id: string;

  @ApiProperty({ example: 'Jane Trainee' })
  name: string;

  @ApiProperty({ format: 'email', example: 'jane.trainee@example.com' })
  email: string;

  @ApiProperty({ enum: UserRole, example: UserRole.TRAINEE })
  role: UserRole;

  @ApiPropertyOptional({ example: '+254712345678' })
  phone?: string;

  @ApiPropertyOptional({ example: 'University of Nairobi' })
  institution?: string;

  @ApiPropertyOptional({ example: 'SCT221-0001/2022' })
  admNo?: string;

  @ApiProperty({
    example: false,
    description: 'Inactive accounts cannot log in. Trainers activate trainees.',
  })
  isActive: boolean;

  @ApiProperty({ type: [String], example: ['TypeScript', 'NestJS'] })
  skills: string[];

  @ApiProperty({ type: [String], example: [] })
  projects: string[];

  @ApiPropertyOptional({ format: 'date-time' })
  lastLogin?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  createdAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  updatedAt?: string;
}
