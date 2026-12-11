import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './schemas/user.schema';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async register(@Body() createUserDto: CreateUserDto): Promise<Partial<User>> {
    if ('role' in createUserDto && createUserDto.role !== undefined) {
      throw new BadRequestException(
        'The role field is managed by the system and cannot be supplied during registration',
      );
    }

    const user = await this.usersService.create(createUserDto);
    const result = user.toObject() as Record<string, unknown>;
    delete result.password;
    return result as unknown as Partial<User>;
  }
}
