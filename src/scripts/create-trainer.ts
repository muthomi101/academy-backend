import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../app.module';
import { describeMongoUri, resolveMongoUri } from '../config/mongo.config';
import { User, UserRole } from '../users/schemas/user.schema';

/**
 * Bootstraps (or promotes) the first trainer account. Registration only
 * ever creates inactive trainees, so a fresh production database needs
 * this one-off script before anyone can activate accounts.
 *
 * Usage:
 *   TRAINER_EMAIL=you@example.com TRAINER_PASSWORD='a-long-password' \
 *     TRAINER_NAME='Your Name' npm run db:create-trainer
 *
 * TRAINER_NAME is optional (defaults to the email local-part). The
 * password is read from the environment only and never logged. Run it
 * deliberately: upserting an existing email promotes it to trainer.
 */
async function createTrainer(): Promise<void> {
  const email = process.env.TRAINER_EMAIL?.trim().toLowerCase();
  const name = process.env.TRAINER_NAME?.trim();
  const password = process.env.TRAINER_PASSWORD;

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error('TRAINER_EMAIL must be a valid email address');
  }
  if (!password || password.length < 12 || password.length > 128) {
    throw new Error('TRAINER_PASSWORD must be 12-128 characters');
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  try {
    const uri = resolveMongoUri(process.env);
    console.log(
      `[CreateTrainer] ${describeMongoUri(uri)} (MONGO_PROFILE=${process.env.MONGO_PROFILE?.trim().toLowerCase() || 'legacy MONGO_URI'})`,
    );

    const userModel = app.get<Model<User>>(getModelToken(User.name));
    const hashedPassword = await bcrypt.hash(password, 12);
    const trainer = await userModel
      .findOneAndUpdate(
        { email },
        {
          $set: {
            name: name || email.split('@')[0],
            email,
            password: hashedPassword,
            role: UserRole.TRAINER,
            isActive: true,
          },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      )
      .exec();
    if (!trainer) throw new Error(`Failed to create trainer ${email}`);

    console.log(`[CreateTrainer] Trainer ready: ${trainer.email}`);
  } finally {
    await app.close();
  }
}

void createTrainer().catch((error: unknown) => {
  console.error(
    `[CreateTrainer] Failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
