import {
  BadRequestException,
  Body,
  Controller,
  Post,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './schemas/user.schema';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  async register(@Body() createUserDto: CreateUserDto): Promise<Partial<User>> {
    if ('role' in createUserDto && createUserDto.role !== undefined) {
      throw new BadRequestException(
        'The role field is managed by the system and cannot be supplied during registration',
      );
    }

    const user = await this.usersService.create(createUserDto);
    const result = typeof (user as any).toObject === 'function'
      ? (user as any).toObject()
      : { ...user };

    delete result.password;
    return result;
  }
}
