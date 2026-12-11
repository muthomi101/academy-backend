import { InjectModel } from '@nestjs/mongoose';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { Journal, JournalDocument } from './schemas/journal.schema';
import { AddJournalDto } from './dto/add-journal.dto';
import { AddCommentDto } from './dto/add-comment.dto';

export interface JournalSummary {
  totalJournals: number;
  lastSubmission: Date | null;
}

@Injectable()
export class JournalsService {
  constructor(
    @InjectModel(Journal.name)
    private readonly journalModel: Model<JournalDocument>,
  ) {}

  async createJournal(traineeId: string, dto: AddJournalDto): Promise<Journal> {
    if (!Types.ObjectId.isValid(traineeId)) {
      throw new NotFoundException('Trainee not found');
    }

    if (dto.date !== undefined) {
      const journalDate = new Date(dto.date);
      if (Number.isNaN(journalDate.getTime())) {
        throw new BadRequestException('date must be a valid date');
      }
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      journalDate.setHours(0, 0, 0, 0);
      if (journalDate > today) {
        throw new ForbiddenException(
          'Cannot submit a journal for a future date',
        );
      }
    }

    const journal = new this.journalModel({
      trainee: traineeId,
      title: dto.title,
      description: dto.description,
      githubLink: dto.githubLink,
      date: dto.date,
      comments: [],
    });

    return journal.save();
  }

  async getJournalsForTrainee(
    traineeId: string,
    page: number | string = 1,
    limit: number | string = 100,
  ): Promise<JournalDocument[]> {
    if (!Types.ObjectId.isValid(traineeId)) {
      throw new NotFoundException('Trainee not found');
    }

    const safePage = Math.max(1, Math.floor(Number(page)) || 1);
    const safeLimit = Math.min(
      100,
      Math.max(1, Math.floor(Number(limit)) || 100),
    );

    return this.journalModel
      .find({ trainee: traineeId })
      .sort({ date: -1, createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .exec();
  }

  async countJournalsForTrainee(traineeId: string): Promise<number> {
    if (!Types.ObjectId.isValid(traineeId)) {
      throw new NotFoundException('Trainee not found');
    }

    return this.journalModel.countDocuments({ trainee: traineeId });
  }

  /**
   * Journal counts and latest submission per trainee in a single
   * aggregation, instead of one query per trainee. Trainees without
   * journals are absent from the returned map.
   */
  async getJournalSummaries(
    traineeIds: string[],
  ): Promise<Map<string, JournalSummary>> {
    const validIds = traineeIds.filter((id) => Types.ObjectId.isValid(id));
    const summaries = new Map<string, JournalSummary>();
    if (!validIds.length) return summaries;

    const rows = (await this.journalModel
      .aggregate([
        {
          $match: {
            trainee: { $in: validIds.map((id) => new Types.ObjectId(id)) },
          },
        },
        {
          $group: {
            _id: '$trainee',
            totalJournals: { $sum: 1 },
            lastSubmission: { $max: '$date' },
          },
        },
      ])
      .exec()) as Array<{
      _id: Types.ObjectId;
      totalJournals: number;
      lastSubmission: Date | null;
    }>;

    for (const row of rows) {
      summaries.set(String(row._id), {
        totalJournals: row.totalJournals,
        lastSubmission: row.lastSubmission ?? null,
      });
    }
    return summaries;
  }

  async addComment(
    journalId: string,
    trainerId: string,
    dto: AddCommentDto,
  ): Promise<Journal> {
    if (
      !Types.ObjectId.isValid(journalId) ||
      !Types.ObjectId.isValid(trainerId)
    ) {
      throw new NotFoundException('Journal or trainer not found');
    }

    const journal = await this.journalModel
      .findOneAndUpdate(
        { _id: journalId },
        {
          $push: {
            comments: {
              trainer: new Types.ObjectId(trainerId),
              comment: dto.comment,
              createdAt: new Date(),
            },
          },
        },
        { returnDocument: 'after' },
      )
      .exec();

    if (!journal) throw new NotFoundException('Journal not found');
    return journal;
  }
}
