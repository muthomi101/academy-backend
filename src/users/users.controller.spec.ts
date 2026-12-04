import { BadRequestException, ExecutionContext } from '@nestjs/common';
import { UsersController } from './users.controller';

describe('UsersController', () => {
  it('rejects a role supplied during public registration', async () => {
    const usersService = { create: jest.fn() };
    const controller = new UsersController(usersService as any);

    await expect(
      controller.register({
        name: 'Trainee',
        email: 'trainee@example.com',
        password: 'long-secure-password',
        role: 'trainer',
      } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('does not expose passwords on successful registration', async () => {
    const user = {
      toObject: () => ({
        _id: 'user-1',
        name: 'Trainee',
        email: 'trainee@example.com',
        password: 'must-not-leak',
      }),
    };
    const usersService = { create: jest.fn().mockResolvedValue(user) };
    const controller = new UsersController(usersService as any);

    const result = await controller.register({
      name: 'Trainee',
      email: 'trainee@example.com',
      password: 'long-secure-password',
    } as any);

    expect(result).not.toHaveProperty('password');
  });
});
