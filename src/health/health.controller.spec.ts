import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { ServiceUnavailableException } from '@nestjs/common';

describe('HealthController', () => {
  it('returns healthy status', async () => {
    const healthService = {
      check: jest.fn().mockResolvedValue({
        status: 'ok',
        server: 'ok',
        db: 'ok',
      }),
      checkLive: jest.fn().mockResolvedValue({ status: 'ok', server: 'ok' }),
    };
    const controller = new HealthController(
      healthService as unknown as HealthService,
    );

    await expect(controller.check()).resolves.toEqual({
      status: 'ok',
      server: 'ok',
      db: 'ok',
    });
  });

  it('returns liveness without a database check', () => {
    const healthService = {
      check: jest.fn(),
      checkLive: jest.fn().mockReturnValue({ status: 'ok', server: 'ok' }),
    };
    const controller = new HealthController(
      healthService as unknown as HealthService,
    );

    expect(controller.checkLive()).toEqual({
      status: 'ok',
      server: 'ok',
    });
    expect(healthService.check).not.toHaveBeenCalled();
  });

  it('returns service unavailable on database failure', async () => {
    const healthService = {
      check: jest.fn().mockResolvedValue({
        status: 'error',
        server: 'ok',
        db: 'error',
      }),
    };
    const controller = new HealthController(
      healthService as unknown as HealthService,
    );

    await expect(controller.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
