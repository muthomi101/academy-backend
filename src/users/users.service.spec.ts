import { ConflictException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserRole } from './schemas/user.schema';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn().mockResolvedValue(true),
}));

describe('UsersService', () => {
  const createQuery = (value: any) => ({
    exec: jest.fn().mockResolvedValue(value),
  });

  let service: UsersService;
  let userModel: any;

  beforeEach(() => {
    userModel = jest.fn().mockImplementation((data) => ({
      ...data,
      save: jest.fn().mockResolvedValue({ ...data, _id: 'user-1' }),
    }));

    userModel.findOne = jest.fn();
    userModel.findById = jest.fn();
    userModel.find = jest.fn();
    userModel.countDocuments = jest.fn();

    service = new UsersService(userModel);
  });

  it('creates a trainee with a hashed password', async () => {
    userModel.findOne.mockReturnValue(createQuery(null));

    const result = await service.create({
      name: 'A Trainee',
      email: 'trainee@example.com',
      password: 'long-secure-password',
    } as any);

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
      } as any),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not activate a missing trainee', async () => {
    userModel.findById.mockResolvedValue(null);

    await expect(service.activateTrainee('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('activates a found trainee', async () => {
    const trainee = {
      isActive: false,
      save: jest.fn().mockResolvedValue({ isActive: true }),
    };
    userModel.findById.mockResolvedValue(trainee);

    await expect(service.activateTrainee('trainee-1')).resolves.toEqual({
      isActive: true,
    });
    expect(trainee.save).toHaveBeenCalled();
  });
});
