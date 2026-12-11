import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class HealthLiveResponseDto {
  @ApiProperty({ example: 'ok' })
  status: string;

  @ApiProperty({ example: 'ok' })
  server: string;
}

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status: string;

  @ApiProperty({ example: 'ok' })
  server: string;

  @ApiProperty({ example: 'ok' })
  db: string;

  @ApiPropertyOptional({ example: 'production' })
  environment?: string;

  @ApiPropertyOptional({ example: 'MongoDB is unavailable' })
  message?: string;
}
