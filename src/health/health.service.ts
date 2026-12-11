import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';

@Injectable()
export class HealthService {
  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    private readonly configService: ConfigService,
  ) {}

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

    try {
      await this.mongoConnection.db?.admin().ping();
      return {
        status: 'ok',
        server: 'ok',
        db: 'ok',
        environment:
          this.configService.get<string>('NODE_ENV') || 'development',
      };
    } catch {
      return { status: 'error', server: 'ok', db: 'error' };
    }
  }
}
