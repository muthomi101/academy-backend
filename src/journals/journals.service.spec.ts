import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { JournalsService } from './journals.service';
import { Model, Types } from 'mongoose';
import type { JournalDocument } from './schemas/journal.schema';

type MockJournalModel = jest.Mock & {
  find: jest.Mock;
  findById: jest.Mock;
  findOneAndUpdate: jest.Mock;
  aggregate: jest.Mock;
  countDocuments: jest.Mock;
};

describe('JournalsService', () => {
  let service: JournalsService;
  let journalModel: MockJournalModel;

  beforeEach(() => {
    journalModel = jest
      .fn()
      .mockImplementation((data: Record<string, unknown>) => ({
        ...data,
        save: jest.fn().mockResolvedValue({ ...data, _id: 'journal-1' }),
      })) as unknown as MockJournalModel;
    journalModel.find = jest.fn();
    journalModel.findById = jest.fn();
    journalModel.findOneAndUpdate = jest.fn();
    journalModel.aggregate = jest.fn();
    journalModel.countDocuments = jest.fn();

    service = new JournalsService(
      journalModel as unknown as Model<JournalDocument>,
    );
  });

  it('creates a journal for a valid trainee id', async () => {
    const traineeId = new Types.ObjectId().toString();

    const result = await service.createJournal(traineeId, {
      title: 'Learning activity',
      description: 'Completed a NestJS exercise',
      date: '2026-12-04',
    });

    expect(result).toMatchObject({
      trainee: traineeId,
      title: 'Learning activity',
      comments: [],
    });
  });

  it('defaults the date to now when omitted', async () => {
    const traineeId = new Types.ObjectId().toString();

    const result = await service.createJournal(traineeId, {
      title: 'Learning activity',
      description: 'Completed a NestJS exercise',
    });

    expect(result.date).toBeInstanceOf(Date);
  });

  it('judges future dates by the Nairobi calendar day, not server UTC', async () => {
    const traineeId = new Types.ObjectId().toString();
    // 21:30Z on Dec 11 is already Dec 12 in Nairobi (UTC+3).
    jest.useFakeTimers().setSystemTime(new Date('2026-12-11T21:30:00.000Z'));
    try {
      await expect(
        service.createJournal(traineeId, {
          title: 'Learning activity',
          description: 'Completed a NestJS exercise',
          date: '2026-12-12',
        }),
      ).resolves.toMatchObject({ title: 'Learning activity' });
      await expect(
        service.createJournal(traineeId, {
          title: 'Learning activity',
          description: 'Completed a NestJS exercise',
          date: '2026-12-13',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    } finally {
      jest.useRealTimers();
    }
  });

  it('rejects an invalid trainee id', async () => {
    await expect(
      service.createJournal('invalid', {
        title: 'Learning activity',
        description: 'Completed a NestJS exercise',
      }),
    ).rejects.toThrow();
  });

  it('gets journals sorted by newest date', async () => {
    const traineeId = new Types.ObjectId().toString();
    const query = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([{ _id: 'journal-1' }]),
    };
    journalModel.find.mockReturnValue(query);

    await expect(service.getJournalsForTrainee(traineeId)).resolves.toEqual([
      { _id: 'journal-1' },
    ]);
    expect(query.sort).toHaveBeenCalledWith({ date: -1, createdAt: -1 });
    expect(query.skip).toHaveBeenCalledWith(0);
    expect(query.limit).toHaveBeenCalledWith(100);
  });

  it('counts journals for a trainee', async () => {
    journalModel.countDocuments.mockResolvedValue(7);

    await expect(
      service.countJournalsForTrainee(new Types.ObjectId().toString()),
    ).resolves.toBe(7);
  });

  it('summarizes journals per trainee in one aggregation', async () => {
    const traineeId = new Types.ObjectId();
    const lastSubmission = new Date('2026-12-10T00:00:00.000Z');
    journalModel.aggregate.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue([
          { _id: traineeId, totalJournals: 3, lastSubmission },
        ]),
    });

    const summaries = await service.getJournalSummaries([
      traineeId.toString(),
      'invalid-id',
    ]);

    expect(summaries.get(traineeId.toString())).toEqual({
      totalJournals: 3,
      lastSubmission,
    });
    expect(summaries.size).toBe(1);
  });

  it('rejects a journal with an invalid date', async () => {
    await expect(
      service.createJournal(new Types.ObjectId().toString(), {
        title: 'Learning activity',
        description: 'Completed a NestJS exercise',
        date: 'not-a-date',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a future-dated journal in the service', async () => {
    await expect(
      service.createJournal(new Types.ObjectId().toString(), {
        title: 'Learning activity',
        description: 'Completed a NestJS exercise',
        date: '2999-01-01',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects comments on a missing journal', async () => {
    journalModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    journalModel.findById.mockResolvedValue(null);

    await expect(
      service.addComment(
        new Types.ObjectId().toString(),
        new Types.ObjectId().toString(),
        { comment: 'Good progress' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects comments beyond the per-journal cap', async () => {
    journalModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    journalModel.findById.mockResolvedValue({ _id: 'journal-1' });

    await expect(
      service.addComment(
        new Types.ObjectId().toString(),
        new Types.ObjectId().toString(),
        { comment: 'One too many' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('adds a comment atomically with $push', async () => {
    const updated = { _id: 'journal-1', comments: [{ comment: 'Well done' }] };
    journalModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(updated),
    });

    await expect(
      service.addComment(
        new Types.ObjectId().toString(),
        new Types.ObjectId().toString(),
        { comment: 'Well done' },
      ),
    ).resolves.toEqual(updated);
    const [, update] = journalModel.findOneAndUpdate.mock.calls[0] as [
      unknown,
      { $push: { comments: { comment: string } } },
      unknown,
    ];
    expect(update.$push.comments.comment).toBe('Well done');
  });
});
