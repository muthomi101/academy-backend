import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { JournalsService } from './journals.service';
import { Types } from 'mongoose';

describe('JournalsService', () => {
  let service: JournalsService;
  let journalModel: any;

  beforeEach(() => {
    journalModel = jest.fn().mockImplementation((data) => ({
      ...data,
      save: jest.fn().mockResolvedValue({ ...data, _id: 'journal-1' }),
    }));
    journalModel.find = jest.fn();
    journalModel.findById = jest.fn();

    service = new JournalsService(journalModel);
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
      exec: jest.fn().mockResolvedValue([{ _id: 'journal-1' }]),
    };
    journalModel.find.mockReturnValue(query);

    await expect(service.getJournalsForTrainee(traineeId)).resolves.toEqual([
      { _id: 'journal-1' },
    ]);
    expect(query.sort).toHaveBeenCalledWith({ date: -1 });
  });

  it('rejects comments on a missing journal', async () => {
    journalModel.findById.mockResolvedValue(null);

    await expect(
      service.addComment(
        new Types.ObjectId().toString(),
        new Types.ObjectId().toString(),
        { comment: 'Good progress' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
