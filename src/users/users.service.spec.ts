import { ConflictException, NotFoundException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { UsersService } from './users.service';
import { User, UserRole } from './schemas/user.schema';

type MockUserModel = jest.Mock & {
  findOne: jest.Mock;
  findById: jest.Mock;
  find: jest.Mock;
  findOneAndUpdate: jest.Mock;
  updateOne: jest.Mock;
  countDocuments: jest.Mock;
};

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn().mockResolvedValue(true),
}));

import * as bcrypt from 'bcrypt';

describe('UsersService', () => {
  const createQuery = (value: any) => ({
    exec: jest.fn().mockResolvedValue(value),
    select: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(value),
  });

  let service: UsersService;
  let userModel: MockUserModel;

  beforeEach(() => {
    userModel = jest
      .fn()
      .mockImplementation((data: Record<string, unknown>) => ({
        ...data,
        save: jest.fn().mockResolvedValue({ ...data, _id: 'user-1' }),
      })) as unknown as MockUserModel;

    userModel.findOne = jest.fn();
    userModel.findById = jest.fn();
    userModel.find = jest.fn();
    userModel.findOneAndUpdate = jest.fn();
    userModel.updateOne = jest.fn();
    userModel.countDocuments = jest.fn();

    service = new UsersService(userModel as unknown as Model<User>);
  });

  it('creates a trainee with a hashed password', async () => {
    userModel.findOne.mockReturnValue(createQuery(null));

    const result = await service.create({
      name: 'A Trainee',
      email: 'trainee@example.com',
      password: 'long-secure-password',
    });

    expect(result).toMatchObject({
      role: UserRole.TRAINEE,
      password: 'hashed-password',
      isActive: false,
    });
  });

  it('rejects a duplicate email', async () => {
    userModel.findOne.mockReturnValue(createQuery({ _id: 'existing-user' }));

    await expect(
      service.create({
        name: 'A Trainee',
        email: 'trainee@example.com',
        password: 'long-secure-password',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not activate a missing trainee', async () => {
    userModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.activateTrainee(new Types.ObjectId().toString()),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not activate a trainee with an invalid id', async () => {
    await expect(service.activateTrainee('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(userModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('activates a found trainee atomically', async () => {
    userModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ isActive: true }),
    });

    await expect(
      service.activateTrainee(new Types.ObjectId().toString()),
    ).resolves.toEqual({ isActive: true });
    expect(userModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ role: UserRole.TRAINEE }),
      { $set: { isActive: true } },
      { returnDocument: 'after' },
    );
  });

  it('floors fractional pagination and reports meta', async () => {
    const query = {
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([{ _id: '1' }, { _id: '2' }]),
    };
    userModel.find.mockReturnValue(query);
    userModel.countDocuments.mockResolvedValue(2);

    const result = await service.getTrainees('2.9', '10.9');

    expect(query.skip).toHaveBeenCalledWith(10);
    expect(query.limit).toHaveBeenCalledWith(10);
    expect(result.meta).toEqual({
      page: 2,
      limit: 10,
      total: 2,
      totalPages: 1,
    });
  });

  it('resets the password when the phone matches after normalization', async () => {
    userModel.findOne.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ _id: 'user-1', phone: '+254723456101' }),
    });
    userModel.updateOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ matchedCount: 1 }),
    });

    await expect(
      service.resetPassword(
        'Trainee@Example.com',
        '0723 456-101',
        'new-secure-password',
      ),
    ).resolves.toBe(true);
    expect(userModel.updateOne).toHaveBeenCalledWith(
      { _id: 'user-1' },
      {
        $set: { password: 'hashed-password' },
        $inc: { tokenVersion: 1 },
      },
    );
  });

  it('does not reset when the phone does not match (and never hashes)', async () => {
    (bcrypt.hash as jest.Mock).mockClear();
    userModel.findOne.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ _id: 'user-1', phone: '+254723456101' }),
    });

    await expect(
      service.resetPassword(
        'trainee@example.com',
        '+254799999999',
        'new-secure-password',
      ),
    ).resolves.toBe(false);
    expect(bcrypt.hash).not.toHaveBeenCalled();
    expect(userModel.updateOne).not.toHaveBeenCalled();
  });

  it('does not reset for an unknown email or a missing phone', async () => {
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    await expect(
      service.resetPassword(
        'nobody@example.com',
        '+254723456101',
        'new-secure-password',
      ),
    ).resolves.toBe(false);

    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: 'user-2' }),
    });
    await expect(
      service.resetPassword(
        'trainee@example.com',
        '+254723456101',
        'new-secure-password',
      ),
    ).resolves.toBe(false);
    expect(userModel.updateOne).not.toHaveBeenCalled();
  });

  it('returns null for findById with an invalid id', async () => {
    await expect(service.findById('not-an-object-id')).resolves.toBeNull();
    expect(userModel.findById).not.toHaveBeenCalled();
  });
});
