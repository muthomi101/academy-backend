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
import { UpdateProfileDto } from '../users/dto/update-profile.dto';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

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
  @Put('profile')
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateProfileDto,
  ) {
    const updated = await this.usersService.updateProfile(
      req.user.userId,
      body,
    );
    if (!updated) {
      throw new NotFoundException('Trainee not found');
    }
    return updated;
  }
}
