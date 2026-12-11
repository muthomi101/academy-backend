import { ApiProperty } from '@nestjs/swagger';
import { JournalResponseDto } from '../../journals/dto/journal-response.dto';

/** Profile subset returned inside dashboard payloads. */
export class TraineeProfileResponseDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  _id: string;

  @ApiProperty({ example: 'Jane Trainee' })
  name: string;

  @ApiProperty({ format: 'email', example: 'jane.trainee@example.com' })
  email: string;

  @ApiProperty({ example: '+254712345678' })
  phone: string;

  @ApiProperty({ example: 'University of Nairobi' })
  institution: string;

  @ApiProperty({ example: 'SCT221-0001/2022' })
  admNo: string;

  @ApiProperty({ type: [String], example: ['TypeScript', 'NestJS'] })
  skills: string[];

  @ApiProperty({ type: [String], example: [] })
  projects: string[];

  @ApiProperty({ example: true })
  isActive: boolean;
}

export class TraineeJournalSummaryResponseDto {
  @ApiProperty({ example: 12 })
  totalJournals: number;

  @ApiProperty({
    format: 'date-time',
    nullable: true,
    example: '2026-12-10T08:30:00.000Z',
  })
  lastSubmission: string | null;

  @ApiProperty({ type: () => [JournalResponseDto] })
  journals: JournalResponseDto[];
}

export class TraineeDashboardResponseDto {
  @ApiProperty({ type: TraineeProfileResponseDto })
  trainee: TraineeProfileResponseDto;

  @ApiProperty({ type: TraineeJournalSummaryResponseDto })
  journalSummary: TraineeJournalSummaryResponseDto;
}
