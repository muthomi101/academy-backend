import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from './users/users.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { TrainerModule } from './trainers/trainer.module';
import { TraineeModule } from './trainees/trainee.module';
import { JournalsModule } from './journals/journals.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      cache: true,
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [],
      useFactory: () => {
        const uri = process.env.MONGO_URI;
        if (!uri) throw new Error('MONGO_URI is required');

        return {
          uri,
          serverSelectionTimeoutMS: 5000,
          maxPoolSize: 20,
          minPoolSize: 2,
        };
      },
    }),
    UsersModule,
    HealthModule,
    AuthModule,
    JournalsModule,
    TrainerModule,
    TraineeModule,
  ],
})
export class AppModule {}
