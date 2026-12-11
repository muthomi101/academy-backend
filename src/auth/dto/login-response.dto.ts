import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../users/schemas/user.schema';

export class LoginResponseDto {
  @ApiProperty({
    description:
      'Bearer access token. Send it as Authorization: Bearer <token>.',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;

  @ApiProperty({ example: '1d', description: 'Access token lifetime.' })
  expiresIn: string;

  @ApiProperty({ enum: UserRole, example: UserRole.TRAINEE })
  role: UserRole;
}
