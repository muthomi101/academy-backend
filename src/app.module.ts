import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { describeMongoUri, resolveMongoUri } from './config/mongo.config';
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
        const uri = resolveMongoUri(process.env);
        new Logger('MongoDB').log(
          `Connecting to ${describeMongoUri(uri)} (MONGO_PROFILE=${process.env.MONGO_PROFILE?.trim().toLowerCase() || 'legacy MONGO_URI'})`,
        );

        return {
          uri,
          // Indexes are built by db:migrate in production; only local
          // dev/test get automatic index builds at startup.
          autoIndex: process.env.NODE_ENV !== 'production',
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
