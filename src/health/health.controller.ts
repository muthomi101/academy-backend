import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthService } from './health.service';
import {
  HealthLiveResponseDto,
  HealthResponseDto,
} from './dto/health-response.dto';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @ApiOperation({
    summary: 'Liveness check',
    description:
      'Public. Confirms the process is up. Does not touch the database.',
  })
  @ApiResponse({ status: 200, type: HealthLiveResponseDto })
  @Get('live')
  checkLive() {
    return this.healthService.checkLive();
  }

  @ApiOperation({
    summary: 'Readiness check',
    description:
      'Public. Pings MongoDB (2s timeout). Returns 503 when the database is unavailable.',
  })
  @ApiResponse({ status: 200, type: HealthResponseDto })
  @ApiResponse({ status: 503, type: HealthResponseDto })
  @Get()
  async check() {
    const health = await this.healthService.check();
    if (health.status !== 'ok') {
      throw new ServiceUnavailableException(health);
    }
    return health;
  }
}
