import {
  Get,
  Param,
  Query,
  UseGuards,
  Controller,
  Post,
  Body,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { JournalsService } from '../journals/journals.service';
import { UsersService } from '../users/users.service';
import { AddCommentDto } from '../journals/dto/add-comment.dto';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

@Controller('trainer')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('trainer')
export class TrainerController {
  constructor(
    private readonly journalsService: JournalsService,
    private readonly usersService: UsersService,
  ) {}

  @Get('trainees')
  async getAllTrainees(@Query('page') page = 1, @Query('limit') limit = 50) {
    return this.usersService.getTrainees(page, limit);
  }

  @Post('activate/:traineeId')
  async activateTrainee(@Param('traineeId') traineeId: string) {
    return this.usersService.activateTrainee(traineeId);
  }

  @Get('journals/:traineeId')
  async getTraineeJournals(
    @Param('traineeId') traineeId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 100,
  ) {
    return this.journalsService.getJournalsForTrainee(traineeId, page, limit);
  }

  @Post('journals/:journalId/comment')
  async addComment(
    @Param('journalId') journalId: string,
    @Body() body: AddCommentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.journalsService.addComment(journalId, req.user.userId, body);
  }

  @Get('dashboard')
  async getDashboard(@Query('page') page = 1, @Query('limit') limit = 100) {
    const traineesResult = await this.usersService.getTrainees(page, limit);
    const trainees = traineesResult.data;

    const summaries = await this.journalsService.getJournalSummaries(
      trainees.map((trainee) => trainee._id.toString()),
    );

    return trainees.map((trainee) => ({
      trainee: {
        _id: trainee._id,
        name: trainee.name,
        email: trainee.email,
        phone: trainee.phone,
        institution: trainee.institution,
        admNo: trainee.admNo,
        skills: trainee.skills,
        projects: trainee.projects,
        isActive: trainee.isActive,
      },
      journalSummary: summaries.get(trainee._id.toString()) ?? {
        totalJournals: 0,
        lastSubmission: null,
      },
    }));
  }
}
