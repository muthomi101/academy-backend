import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { User } from './schemas/user.schema';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({
    summary: 'Register a new trainee account',
    description:
      'Public. Rate limited to 10 requests/minute per IP. Creates an **inactive trainee** account — a trainer must activate it before login works. Do not send a `role` field: roles are assigned by the system (and unknown fields are rejected).',
  })
  @ApiResponse({ status: 201, type: UserResponseDto })
  @ApiResponse({
    status: 400,
    type: ApiErrorResponseDto,
    description: 'Validation failed, or role field supplied',
  })
  @ApiResponse({
    status: 409,
    type: ApiErrorResponseDto,
    description: 'Email already registered',
  })
  @ApiResponse({
    status: 429,
    type: ApiErrorResponseDto,
    description: 'Too many requests — rate limit exceeded',
  })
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
