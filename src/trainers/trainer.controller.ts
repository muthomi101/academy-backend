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
  async getTraineeJournals(@Param('traineeId') traineeId: string) {
    return this.journalsService.getJournalsForTrainee(traineeId);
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
  async getDashboard() {
    const traineesResult = await this.usersService.getTrainees(1, 100);
    const trainees = traineesResult.data;

    return Promise.all(
      trainees.map(async (trainee) => {
        const traineeId = trainee._id.toString();
        const journals =
          await this.journalsService.getJournalsForTrainee(traineeId);

        return {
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
          journalSummary: {
            totalJournals: journals.length,
            lastSubmission: journals.length ? journals[0].date : null,
          },
        };
      }),
    );
  }
}
