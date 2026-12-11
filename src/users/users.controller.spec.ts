import { BadRequestException } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import type { CreateUserDto } from './dto/create-user.dto';

describe('UsersController', () => {
  it('rejects a role supplied during public registration', async () => {
    const usersService = { create: jest.fn() };
    const controller = new UsersController(
      usersService as unknown as UsersService,
    );

    await expect(
      controller.register({
        name: 'Trainee',
        email: 'trainee@example.com',
        password: 'long-secure-password',
        role: 'trainer',
      } as unknown as CreateUserDto),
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
    const controller = new UsersController(
      usersService as unknown as UsersService,
    );

    const result = await controller.register({
      name: 'Trainee',
      email: 'trainee@example.com',
      password: 'long-secure-password',
    });

    expect(result).not.toHaveProperty('password');
  });
});
