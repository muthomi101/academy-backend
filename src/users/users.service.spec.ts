import { ConflictException, NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';
import { UsersService } from './users.service';
import { User, UserRole } from './schemas/user.schema';

type MockUserModel = jest.Mock & {
  findOne: jest.Mock;
  findById: jest.Mock;
  find: jest.Mock;
  countDocuments: jest.Mock;
};

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn().mockResolvedValue(true),
}));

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
    userModel.findOne.mockResolvedValue(null);

    await expect(service.activateTrainee('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('activates a found trainee', async () => {
    const trainee = {
      isActive: false,
      save: jest.fn().mockResolvedValue({ isActive: true }),
    };
    userModel.findOne.mockResolvedValue(trainee);

    await expect(service.activateTrainee('trainee-1')).resolves.toEqual({
      isActive: true,
    });
    expect(trainee.save).toHaveBeenCalled();
  });
});
