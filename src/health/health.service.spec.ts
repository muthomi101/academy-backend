import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;
  let connection: {
    readyState: number;
    db: { admin: () => { ping: jest.Mock } };
  };
  let ping: jest.Mock;

  beforeEach(async () => {
    ping = jest.fn().mockResolvedValue({ ok: 1 });
    connection = {
      readyState: 1,
      db: { admin: () => ({ ping }) },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: getConnectionToken(),
          useValue: connection,
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('liveness does not touch the database', () => {
    expect(service.checkLive()).toEqual({
      status: 'ok',
      server: 'ok',
    });
  });

  it('readiness reports ok when MongoDB answers a ping', async () => {
    await expect(service.check()).resolves.toEqual({
      status: 'ok',
      server: 'ok',
      db: 'ok',
      environment: 'development',
    });
    expect(ping).toHaveBeenCalledTimes(1);
  });

  it('readiness reports error when MongoDB is disconnected', async () => {
    connection.readyState = 0;
    await expect(service.check()).resolves.toEqual({
      status: 'error',
      server: 'ok',
      db: 'error',
      message: 'MongoDB is unavailable',
    });
    expect(ping).not.toHaveBeenCalled();
  });

  it('readiness reports error when the ping fails', async () => {
    ping.mockRejectedValue(new Error('connection reset'));
    await expect(service.check()).resolves.toEqual({
      status: 'error',
      server: 'ok',
      db: 'error',
    });
  });
});
