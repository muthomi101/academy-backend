import { NestFactory } from '@nestjs/core';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import { AppModule } from '../app.module';
import { describeMongoUri, resolveMongoUri } from '../config/mongo.config';
import { Journal } from '../journals/schemas/journal.schema';
import { Project, ProjectSchema } from '../projects/schemas/project.schema';
import { User } from '../users/schemas/user.schema';

/**
 * Creates the MongoDB collections and indexes declared by the Mongoose
 * schemas (User, Journal, Project) on the database selected by
 * MONGO_PROFILE (see src/config/mongo.config.ts).
 *
 * Idempotent: collections are created if absent and indexes are synced
 * to the schemas (syncIndexes creates missing indexes and drops indexes
 * no longer declared, so the schema is the source of truth). Documents
 * are never touched. Run with: npm run db:migrate
 */
async function migrate(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  try {
    const uri = resolveMongoUri(process.env);
    const profile =
      process.env.MONGO_PROFILE?.trim().toLowerCase() || 'legacy MONGO_URI';
    console.log(
      `[DbMigrate] Migrating ${describeMongoUri(uri)} (MONGO_PROFILE=${profile})`,
    );

    const connection = app.get<Connection>(getConnectionToken());

    const projectModel =
      (connection.models[Project.name] as Model<Project> | undefined) ??
      connection.model<Project>(Project.name, ProjectSchema);

    const models: Model<any>[] = [
      app.get<Model<User>>(getModelToken(User.name)),
      app.get<Model<Journal>>(getModelToken(Journal.name)),
      projectModel,
    ];

    // Preflight: syncIndexes would fail partway through if unique-index
    // data conflicts exist. Fail before changing anything instead.
    const duplicateChecks: Array<{
      label: string;
      duplicates: unknown[];
    }> = [
      {
        label: 'email',
        duplicates: await models[0]
          .aggregate([
            { $group: { _id: { $toLower: '$email' }, count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } },
          ])
          .exec(),
      },
      {
        label: 'project name',
        duplicates: await projectModel
          .aggregate([
            { $group: { _id: '$name', count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } },
          ])
          .exec(),
      },
    ];
    for (const { label, duplicates } of duplicateChecks) {
      if (duplicates.length > 0) {
        throw new Error(
          `Cannot sync indexes: ${duplicates.length} duplicate ${label}(s) exist. Resolve the duplicates first.`,
        );
      }
    }

    for (const model of models) {
      const collectionName = model.collection.name;
      const existing = await connection.db
        ?.listCollections({ name: collectionName })
        .toArray();
      if (!existing?.length) {
        await model.createCollection();
        console.log(`[DbMigrate] Created collection "${collectionName}"`);
      }
      await model.syncIndexes();
      const indexes = await model.listIndexes();
      console.log(
        `[DbMigrate] Collection "${collectionName}" ready (indexes: ${indexes
          .map((index: { name: string }) => index.name)
          .join(', ')})`,
      );
    }
  } finally {
    await app.close();
  }
}

void migrate().catch((error: unknown) => {
  console.error(
    `[DbMigrate] Migration failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
