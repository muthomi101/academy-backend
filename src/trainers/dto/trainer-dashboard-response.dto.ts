import { ApiProperty } from '@nestjs/swagger';
import { TraineeProfileResponseDto } from '../../trainees/dto/trainee-dashboard-response.dto';

export class TrainerJournalSummaryResponseDto {
  @ApiProperty({ example: 12 })
  totalJournals: number;

  @ApiProperty({
    format: 'date-time',
    nullable: true,
    example: '2026-12-10T08:30:00.000Z',
  })
  lastSubmission: string | null;
}

export class TrainerDashboardItemResponseDto {
  @ApiProperty({ type: TraineeProfileResponseDto })
  trainee: TraineeProfileResponseDto;

  @ApiProperty({ type: TrainerJournalSummaryResponseDto })
  journalSummary: TrainerJournalSummaryResponseDto;
}
