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
import { JournalResponseDto } from '../journals/dto/journal-response.dto';
import { PaginatedUsersResponseDto } from '../users/dto/paginated-users-response.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { TrainerDashboardItemResponseDto } from './dto/trainer-dashboard-response.dto';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

@ApiTags('Trainer')
@ApiBearerAuth('bearerAuth')
@ApiResponse({
  status: 401,
  type: ApiErrorResponseDto,
  description: 'Unauthorized — missing or invalid access token',
})
@ApiResponse({
  status: 403,
  type: ApiErrorResponseDto,
  description: 'Forbidden — requires the trainer role',
})
@Controller('trainer')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('trainer')
export class TrainerController {
  constructor(
    private readonly journalsService: JournalsService,
    private readonly usersService: UsersService,
  ) {}

  @ApiOperation({
    summary: 'List trainees',
    description:
      'Paginated list of trainee accounts, newest first. `limit` is clamped to 1–100 by the service.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 50 })
  @ApiResponse({ status: 200, type: PaginatedUsersResponseDto })
  @Get('trainees')
  async getAllTrainees(@Query('page') page = 1, @Query('limit') limit = 50) {
    return this.usersService.getTrainees(page, limit);
  }

  @ApiOperation({
    summary: 'Activate a trainee',
    description:
      'Sets `isActive` to true so the trainee can log in. Returns the updated trainee.',
  })
  @ApiParam({
    name: 'traineeId',
    description: 'Trainee user ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({ status: 201, type: UserResponseDto })
  @ApiResponse({
    status: 404,
    type: ApiErrorResponseDto,
    description: 'Trainee not found',
  })
  @Post('activate/:traineeId')
  async activateTrainee(@Param('traineeId') traineeId: string) {
    return this.usersService.activateTrainee(traineeId);
  }

  @ApiOperation({
    summary: "List a trainee's journals",
    description:
      'Journals for one trainee, newest first. `limit` is clamped to 1–100 by the service.',
  })
  @ApiParam({
    name: 'traineeId',
    description: 'Trainee user ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 100 })
  @ApiResponse({ status: 200, type: [JournalResponseDto] })
  @ApiResponse({
    status: 404,
    type: ApiErrorResponseDto,
    description: 'Trainee not found',
  })
  @Get('journals/:traineeId')
  async getTraineeJournals(
    @Param('traineeId') traineeId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 100,
  ) {
    return this.journalsService.getJournalsForTrainee(traineeId, page, limit);
  }

  @ApiOperation({
    summary: 'Comment on a journal',
    description:
      'Appends a comment from the authenticated trainer and returns the updated journal. A journal can hold at most 500 comments.',
  })
  @ApiParam({
    name: 'journalId',
    description: 'Journal ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439033',
  })
  @ApiResponse({ status: 201, type: JournalResponseDto })
  @ApiResponse({
    status: 400,
    type: ApiErrorResponseDto,
    description:
      'Validation failed, or the journal already has the maximum number of comments',
  })
  @ApiResponse({
    status: 404,
    type: ApiErrorResponseDto,
    description: 'Journal not found',
  })
  @Post('journals/:journalId/comment')
  async addComment(
    @Param('journalId') journalId: string,
    @Body() body: AddCommentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.journalsService.addComment(journalId, req.user.userId, body);
  }

  @ApiOperation({
    summary: 'Trainer dashboard',
    description:
      'One entry per trainee (same pagination as the trainees list): trainee profile plus journal count and last submission date.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 100 })
  @ApiResponse({ status: 200, type: [TrainerDashboardItemResponseDto] })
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
