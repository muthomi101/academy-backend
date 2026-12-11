import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Req,
  Put,
  NotFoundException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { JournalsService } from '../journals/journals.service';
import { UsersService } from '../users/users.service';
import { AddJournalDto } from '../journals/dto/add-journal.dto';
import { JournalResponseDto } from '../journals/dto/journal-response.dto';
import { UpdateProfileDto } from '../users/dto/update-profile.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { TraineeDashboardResponseDto } from './dto/trainee-dashboard-response.dto';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

@ApiTags('Trainee')
@ApiBearerAuth('bearerAuth')
@ApiResponse({
  status: 401,
  type: ApiErrorResponseDto,
  description: 'Unauthorized — missing or invalid access token',
})
@ApiResponse({
  status: 403,
  type: ApiErrorResponseDto,
  description: 'Forbidden — requires the trainee role',
})
@Controller('trainee')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('trainee')
export class TraineeController {
  constructor(
    private readonly journalsService: JournalsService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Trainee Dashboard
   * Returns user profile + journal summary
   */
  @ApiOperation({
    summary: 'Get my dashboard',
    description:
      'Returns the authenticated trainee profile plus a journal summary (total count, last submission date, and the most recent journals).',
  })
  @ApiResponse({ status: 200, type: TraineeDashboardResponseDto })
  @ApiResponse({
    status: 404,
    type: ApiErrorResponseDto,
    description: 'Trainee not found',
  })
  @Get('dashboard')
  async getDashboard(@Req() req: AuthenticatedRequest) {
    const userId = req.user.userId;

    // Get profile
    const trainee = await this.usersService.findById(userId);
    if (!trainee) {
      throw new NotFoundException('Trainee not found');
    }

    // Get journals (accurate total independent of the returned page size)
    const [journals, totalJournals] = await Promise.all([
      this.journalsService.getJournalsForTrainee(userId),
      this.journalsService.countJournalsForTrainee(userId),
    ]);

    return {
      trainee: {
        _id: trainee._id.toString(),
        name: trainee.name,
        email: trainee.email,
        phone: trainee.phone ?? '',
        institution: trainee.institution ?? '',
        admNo: trainee.admNo ?? '',
        skills: trainee.skills ?? [],
        projects: trainee.projects ?? [],
        isActive: trainee.isActive ?? false,
      },
      journalSummary: {
        totalJournals,
        lastSubmission: journals.length ? journals[0].date : null,
        journals,
      },
    };
  }

  /**
   * Add a new journal
   */
  @ApiOperation({
    summary: 'Submit a journal entry',
    description:
      '`date` is optional (defaults to now). Future dates are rejected with 403; calendar days are compared in the Africa/Nairobi timezone.',
  })
  @ApiResponse({ status: 201, type: JournalResponseDto })
  @ApiResponse({
    status: 400,
    type: ApiErrorResponseDto,
    description: 'Validation failed, or invalid date',
  })
  @ApiResponse({
    status: 403,
    type: ApiErrorResponseDto,
    description: 'Cannot submit a journal for a future date',
  })
  @Post('journal')
  async addJournal(
    @Req() req: AuthenticatedRequest,
    @Body() body: AddJournalDto,
  ) {
    // Date validity and future-date rejection live in JournalsService.
    return this.journalsService.createJournal(req.user.userId, body);
  }

  /**
   * Update trainee profile (skills, projects, institution)
   */
  @ApiOperation({
    summary: 'Update my profile',
    description:
      'Partial update: send only the fields to change (phone, institution, admNo, skills, projects). At least one permitted field is required.',
  })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({
    status: 400,
    type: ApiErrorResponseDto,
    description: 'Validation failed, or no permitted profile fields supplied',
  })
  @ApiResponse({
    status: 404,
    type: ApiErrorResponseDto,
    description: 'User not found',
  })
  @Put('profile')
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateProfileDto,
  ) {
    // UsersService.updateProfile throws NotFoundException when the
    // trainee does not exist, so no null check is needed here.
    return this.usersService.updateProfile(req.user.userId, body);
  }
}
