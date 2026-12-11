import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({
    summary: 'Log in',
    description:
      'Public. Rate limited to 5 requests/minute per IP. Only active accounts can log in — a newly registered trainee must be activated by a trainer first. Returns a Bearer access token to send as `Authorization: Bearer <token>` (or paste it into Scalar via Authorize).',
  })
  @ApiResponse({ status: 201, type: LoginResponseDto })
  @ApiResponse({
    status: 400,
    type: ApiErrorResponseDto,
    description: 'Validation failed',
  })
  @ApiResponse({
    status: 401,
    type: ApiErrorResponseDto,
    description:
      'Invalid credentials (unknown email, wrong password, or inactive account)',
  })
  @ApiResponse({
    status: 429,
    type: ApiErrorResponseDto,
    description: 'Too many requests — rate limit exceeded',
  })
  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(@Body() loginDto: LoginDto) {
    const user = await this.authService.validateUser(
      loginDto.email,
      loginDto.password,
    );
    return this.authService.login(user);
  }

  @ApiOperation({
    summary: 'Reset password',
    description:
      'Public. Rate limited to 10 requests/minute per IP, with additional per-account lockout after repeated failed verifications. Verifies the email + phone number on file, then sets the new password. Failures return a generic 401.',
  })
  @ApiResponse({ status: 201, type: MessageResponseDto })
  @ApiResponse({
    status: 400,
    type: ApiErrorResponseDto,
    description: 'Validation failed',
  })
  @ApiResponse({
    status: 401,
    type: ApiErrorResponseDto,
    description:
      'Invalid credentials — email/phone do not match, or account is locked out',
  })
  @ApiResponse({
    status: 429,
    type: ApiErrorResponseDto,
    description: 'Too many requests — rate limit exceeded',
  })
  @Post('reset-password')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(
      dto.email,
      dto.phone,
      dto.newPassword,
    );
  }
}
