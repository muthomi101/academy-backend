import { InjectModel } from '@nestjs/mongoose';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { Journal, JournalDocument } from './schemas/journal.schema';
import { AddJournalDto } from './dto/add-journal.dto';
import { AddCommentDto } from './dto/add-comment.dto';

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

  async getJournalsForTrainee(traineeId: string) {
    if (!Types.ObjectId.isValid(traineeId)) {
      throw new NotFoundException('Trainee not found');
    }

    return this.journalModel
      .find({ trainee: traineeId })
      .sort({ date: -1, createdAt: -1 })
      .limit(100)
      .exec();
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

    const journal = await this.journalModel.findById(journalId);
    if (!journal) throw new NotFoundException('Journal not found');

    journal.comments.push({
      trainer: new Types.ObjectId(trainerId),
      comment: dto.comment,
      createdAt: new Date(),
    });

    return journal.save();
  }
}
