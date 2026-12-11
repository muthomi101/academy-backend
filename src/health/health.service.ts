import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';

const PING_TIMEOUT_MS = 2000;

@Injectable()
export class HealthService {
  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    private readonly configService: ConfigService,
  ) {}

  /** Liveness: the process is up. Never touches the database. */
  checkLive() {
    return { status: 'ok', server: 'ok' };
  }

  /** Readiness: the database answers a ping within a tight timeout. */
  async check() {
    const state = this.mongoConnection.readyState;
    const dbConnected = state === ConnectionStates.connected;

    if (!dbConnected) {
      return {
        status: 'error',
        server: 'ok',
        db: 'error',
        message: 'MongoDB is unavailable',
      };
    }

    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.mongoConnection.db?.admin().ping() ??
          Promise.reject(new Error('MongoDB client unavailable')),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error('MongoDB ping timed out')),
            PING_TIMEOUT_MS,
          );
        }),
      ]);
      return {
        status: 'ok',
        server: 'ok',
        db: 'ok',
        environment:
          this.configService.get<string>('NODE_ENV') || 'development',
      };
    } catch {
      return { status: 'error', server: 'ok', db: 'error' };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
