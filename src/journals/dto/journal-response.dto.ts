import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class JournalCommentResponseDto {
  @ApiProperty({
    description: 'Trainer user ID',
    example: '507f1f77bcf86cd799439022',
  })
  trainer: string;

  @ApiProperty({ example: 'Good progress — keep going.' })
  comment: string;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export class JournalResponseDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439033' })
  _id: string;

  @ApiProperty({
    description: 'Trainee user ID',
    example: '507f1f77bcf86cd799439011',
  })
  trainee: string;

  @ApiProperty({ example: 'Day 1: NestJS modules and providers' })
  title: string;

  @ApiProperty({ example: 'Built my first module and wired the service.' })
  description: string;

  @ApiPropertyOptional({
    format: 'uri',
    example: 'https://github.com/example/learning-journal',
  })
  githubLink?: string;

  @ApiProperty({ type: () => [JournalCommentResponseDto] })
  comments: JournalCommentResponseDto[];

  @ApiProperty({ format: 'date-time' })
  date: string;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt: string;
}
