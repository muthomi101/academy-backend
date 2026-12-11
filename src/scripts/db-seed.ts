import { NestFactory } from '@nestjs/core';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import type { Connection, Model, Types } from 'mongoose';
import { AppModule } from '../app.module';
import { describeMongoUri, resolveMongoUri } from '../config/mongo.config';
import {
  Journal,
  type JournalDocument,
} from '../journals/schemas/journal.schema';
import { Project, ProjectSchema } from '../projects/schemas/project.schema';
import { User, UserRole } from '../users/schemas/user.schema';

/**
 * Seeds sample data matching the real Mongoose schema fields
 * (src/users/schemas/user.schema.ts, src/journals/schemas/journal.schema.ts,
 * src/projects/schemas/project.schema.ts) so the API has records to work
 * with locally. Idempotent: users upsert by email, projects by name, and
 * journals by (trainee, title), so re-running never duplicates records.
 *
 * Every seeded account uses the password in SAMPLE_PASSWORD below
 * (bcrypt-hashed with the same 12 rounds as UsersService; most accounts are
 * isActive so they can log in — one trainee is deliberately inactive to
 * exercise the trainer activation flow).
 *
 * Refuses to run against the prod profile. Run with: npm run db:seed
 */
const SAMPLE_PASSWORD = 'Password123!';

function daysAgo(days: number, hour = 9): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

interface SeedUser {
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  institution: string;
  admNo: string;
  isActive: boolean;
  skills: string[];
  projects: string[];
  lastLogin?: Date;
}

const SEED_USERS: SeedUser[] = [
  {
    name: 'David Otieno',
    email: 'david.otieno@alcodist.academy',
    role: UserRole.TRAINER,
    phone: '+254712345001',
    institution: 'Alcodist Academy',
    admNo: '',
    isActive: true,
    skills: ['Node.js', 'NestJS', 'MongoDB', 'System Design'],
    projects: ['Academy Journal API'],
    lastLogin: daysAgo(0, 8),
  },
  {
    name: 'Grace Wanjiru',
    email: 'grace.wanjiru@alcodist.academy',
    role: UserRole.TRAINER,
    phone: '+254712345002',
    institution: 'Alcodist Academy',
    admNo: '',
    isActive: true,
    skills: ['React', 'TypeScript', 'UI Engineering', 'Mentorship'],
    projects: ['Trainee Portal'],
    lastLogin: daysAgo(1, 10),
  },
  {
    name: 'Brian Kamau',
    email: 'brian.kamau@alcodist.academy',
    role: UserRole.TRAINEE,
    phone: '+254723456101',
    institution: 'Kenyatta University',
    admNo: 'KU/2023/0451',
    isActive: true,
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
    projects: ['Academy Journal API', 'Trainee Portal'],
    lastLogin: daysAgo(1, 11),
  },
  {
    name: 'Mary Achieng',
    email: 'mary.achieng@alcodist.academy',
    role: UserRole.TRAINEE,
    phone: '+254723456102',
    institution: 'University of Nairobi',
    admNo: 'SCT221-0087/2022',
    isActive: true,
    skills: ['TypeScript', 'NestJS', 'PostgreSQL', 'Mongoose'],
    projects: ['Academy Journal API', 'Learning Tracker'],
    lastLogin: daysAgo(2, 14),
  },
  {
    name: 'Faith Chebet',
    email: 'faith.chebet@alcodist.academy',
    role: UserRole.TRAINEE,
    phone: '+254723456103',
    institution: 'Moi University',
    admNo: 'SCT222-0120/2022',
    isActive: true,
    skills: ['React', 'TypeScript', 'Tailwind CSS'],
    projects: ['Trainee Portal', 'Learning Tracker'],
    lastLogin: daysAgo(0, 7),
  },
  {
    name: 'Kevin Mutiso',
    email: 'kevin.mutiso@alcodist.academy',
    role: UserRole.TRAINEE,
    phone: '+254723456104',
    institution: 'Technical University of Kenya',
    admNo: 'TUK/2023/0319',
    isActive: true,
    skills: ['Node.js', 'Docker', 'REST APIs'],
    projects: ['Learning Tracker'],
    lastLogin: daysAgo(3, 16),
  },
  {
    name: 'Peter Njoroge',
    email: 'peter.njoroge@alcodist.academy',
    role: UserRole.TRAINEE,
    phone: '+254723456105',
    institution: 'Jomo Kenyatta University of Agriculture and Technology',
    admNo: 'SCT221-0174/2021',
    isActive: false,
    skills: ['HTML', 'CSS', 'JavaScript'],
    projects: [],
  },
];

interface SeedProject {
  name: string;
  description: string;
  repoLink: string;
  contributorEmails: string[];
}

const SEED_PROJECTS: SeedProject[] = [
  {
    name: 'Academy Journal API',
    description:
      'NestJS and MongoDB backend where trainees submit dated learning journals and trainers review progress and leave comments.',
    repoLink: 'https://github.com/alcodist-academy/journal-api',
    contributorEmails: [
      'david.otieno@alcodist.academy',
      'brian.kamau@alcodist.academy',
      'mary.achieng@alcodist.academy',
    ],
  },
  {
    name: 'Trainee Portal',
    description:
      'React and TypeScript frontend for the trainee dashboard, profile updates, and journal submission form.',
    repoLink: 'https://github.com/alcodist-academy/trainee-portal',
    contributorEmails: [
      'grace.wanjiru@alcodist.academy',
      'faith.chebet@alcodist.academy',
      'brian.kamau@alcodist.academy',
    ],
  },
  {
    name: 'Learning Tracker',
    description:
      'Progress tracking tool that summarises journal submissions, skills, and project involvement per trainee.',
    repoLink: 'https://github.com/alcodist-academy/learning-tracker',
    contributorEmails: [
      'mary.achieng@alcodist.academy',
      'faith.chebet@alcodist.academy',
      'kevin.mutiso@alcodist.academy',
    ],
  },
];

interface SeedComment {
  trainerEmail: string;
  comment: string;
  daysAgo: number;
}

interface SeedJournal {
  traineeEmail: string;
  title: string;
  description: string;
  githubLink: string;
  dateDaysAgo: number;
  comments: SeedComment[];
}

const SEED_JOURNALS: SeedJournal[] = [
  {
    traineeEmail: 'brian.kamau@alcodist.academy',
    title: 'Set up NestJS project structure',
    description:
      'Created the NestJS application skeleton with feature modules for auth, users, and journals. Configured MongoDB connection via MONGO_PROFILE and wired up the health endpoint.',
    githubLink: 'https://github.com/alcodist-academy/journal-api/commit/a1b2c3',
    dateDaysAgo: 9,
    comments: [
      {
        trainerEmail: 'david.otieno@alcodist.academy',
        comment:
          'Good structure. Consider a dedicated config module so the Mongo URI resolution is testable.',
        daysAgo: 8,
      },
    ],
  },
  {
    traineeEmail: 'brian.kamau@alcodist.academy',
    title: 'Implemented journal submission endpoint',
    description:
      'Added POST /trainee/journal with DTO validation. Future-dated submissions are rejected and the trainee id comes from the authenticated JWT rather than the request body.',
    githubLink: 'https://github.com/alcodist-academy/journal-api/commit/d4e5f6',
    dateDaysAgo: 5,
    comments: [
      {
        trainerEmail: 'david.otieno@alcodist.academy',
        comment:
          'Validation looks solid. Add an e2e test for the future-date rejection next.',
        daysAgo: 4,
      },
    ],
  },
  {
    traineeEmail: 'brian.kamau@alcodist.academy',
    title: 'Added tests for the journals service',
    description:
      'Wrote unit tests for createJournal and getJournalsForTrainee with a mocked Mongoose model, covering the invalid ObjectId path.',
    githubLink: 'https://github.com/alcodist-academy/journal-api/commit/g7h8i9',
    dateDaysAgo: 1,
    comments: [],
  },
  {
    traineeEmail: 'mary.achieng@alcodist.academy',
    title: 'MongoDB schema modelling with Mongoose',
    description:
      'Modelled User, Journal, and Project schemas with timestamps, a unique email index, and a compound trainee+date index for journal history queries.',
    githubLink: 'https://github.com/alcodist-academy/journal-api/commit/j1k2l3',
    dateDaysAgo: 8,
    comments: [],
  },
  {
    traineeEmail: 'mary.achieng@alcodist.academy',
    title: 'Built the trainee dashboard endpoint',
    description:
      'GET /trainee/dashboard returns the trainee profile plus a journal summary with total count and latest submission date, sorted newest first.',
    githubLink: 'https://github.com/alcodist-academy/journal-api/commit/m4n5o6',
    dateDaysAgo: 3,
    comments: [
      {
        trainerEmail: 'grace.wanjiru@alcodist.academy',
        comment:
          'Nice summary shape for the frontend. Keep the journal list capped so the payload stays small.',
        daysAgo: 2,
      },
    ],
  },
  {
    traineeEmail: 'faith.chebet@alcodist.academy',
    title: 'Frontend journal form with React Hook Form',
    description:
      'Built the new-journal form with React Hook Form and Zod validation for title, description, GitHub link, and date fields.',
    githubLink:
      'https://github.com/alcodist-academy/trainee-portal/commit/p7q8r9',
    dateDaysAgo: 7,
    comments: [
      {
        trainerEmail: 'grace.wanjiru@alcodist.academy',
        comment:
          'Clean form UX. Disable submit while pending and surface the API error message inline.',
        daysAgo: 6,
      },
    ],
  },
  {
    traineeEmail: 'faith.chebet@alcodist.academy',
    title: 'Connected frontend to the JWT-authenticated API',
    description:
      'Stored the access token after login, attached it via an axios interceptor, and handled 401 responses by redirecting back to the login page.',
    githubLink:
      'https://github.com/alcodist-academy/trainee-portal/commit/s1t2u3',
    dateDaysAgo: 2,
    comments: [],
  },
  {
    traineeEmail: 'kevin.mutiso@alcodist.academy',
    title: 'REST API pagination for trainee listing',
    description:
      'Added page/limit pagination to GET /trainer/trainees with safe bounds (limit capped at 100) and total/totalPages metadata.',
    githubLink: 'https://github.com/alcodist-academy/journal-api/commit/v4w5x6',
    dateDaysAgo: 6,
    comments: [],
  },
  {
    traineeEmail: 'kevin.mutiso@alcodist.academy',
    title: 'Deployment with Docker Compose',
    description:
      'Containerised the API and MongoDB with docker-compose, adding healthchecks so the backend only starts once MongoDB is accepting connections.',
    githubLink:
      'https://github.com/alcodist-academy/learning-tracker/commit/y7z8a9',
    dateDaysAgo: 4,
    comments: [
      {
        trainerEmail: 'david.otieno@alcodist.academy',
        comment:
          'Healthchecks are a good call. Document the MONGO_PROFILE switch in the README so the team does not hardcode URIs.',
        daysAgo: 3,
      },
    ],
  },
];

async function seed(): Promise<void> {
  const profile = process.env.MONGO_PROFILE?.trim().toLowerCase();
  if (profile === 'prod') {
    throw new Error(
      'Refusing to seed sample data with MONGO_PROFILE=prod. Set MONGO_PROFILE=local to seed the local database.',
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  try {
    const uri = resolveMongoUri(process.env);
    console.log(
      `[DbSeed] Seeding ${describeMongoUri(uri)} (MONGO_PROFILE=${profile || 'legacy MONGO_URI'})`,
    );

    // Refuse by resolved target, not just the profile label: a legacy
    // MONGO_URI or a mislabeled local URI must never seed sample
    // (known-password) accounts into a remote/production database.
    const LOCAL_SEED_HOSTS = new Set([
      '127.0.0.1',
      'localhost',
      '::1',
      '[::1]',
      'mongo',
      'host.docker.internal',
    ]);
    let seedHost = '';
    try {
      seedHost = new URL(uri).hostname;
    } catch {
      seedHost = '';
    }
    if (!LOCAL_SEED_HOSTS.has(seedHost)) {
      throw new Error(
        `Refusing to seed non-local MongoDB host "${seedHost || 'unknown'}". Seeding is only allowed against a local database.`,
      );
    }

    const connection = app.get<Connection>(getConnectionToken());
    const userModel = app.get<Model<User>>(getModelToken(User.name));
    const journalModel = app.get<Model<JournalDocument>>(
      getModelToken(Journal.name),
    );
    const projectModel =
      (connection.models[Project.name] as Model<Project> | undefined) ??
      connection.model<Project>(Project.name, ProjectSchema);

    await Promise.all([
      userModel.createIndexes(),
      journalModel.createIndexes(),
      projectModel.createIndexes(),
    ]);

    const hashedPassword = await bcrypt.hash(SAMPLE_PASSWORD, 12);

    const usersByEmail = new Map<string, User>();
    for (const seedUser of SEED_USERS) {
      const user = await userModel
        .findOneAndUpdate(
          { email: seedUser.email },
          {
            $set: {
              ...seedUser,
              email: seedUser.email.toLowerCase(),
              password: hashedPassword,
            },
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
        )
        .exec();
      if (!user) throw new Error(`Failed to seed user ${seedUser.email}`);
      usersByEmail.set(seedUser.email, user);
    }

    const userId = (email: string): Types.ObjectId => {
      const user = usersByEmail.get(email);
      if (!user) throw new Error(`Seeded user not found: ${email}`);
      return user._id;
    };

    for (const seedProject of SEED_PROJECTS) {
      await projectModel
        .findOneAndUpdate(
          { name: seedProject.name },
          {
            $set: {
              name: seedProject.name,
              description: seedProject.description,
              repoLink: seedProject.repoLink,
              contributors: seedProject.contributorEmails.map(userId),
            },
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
        )
        .exec();
    }

    for (const seedJournal of SEED_JOURNALS) {
      const trainee = userId(seedJournal.traineeEmail);
      await journalModel
        .findOneAndUpdate(
          { trainee, title: seedJournal.title },
          {
            $set: {
              trainee,
              title: seedJournal.title,
              description: seedJournal.description,
              githubLink: seedJournal.githubLink,
              date: daysAgo(seedJournal.dateDaysAgo),
              comments: seedJournal.comments.map((comment) => ({
                trainer: userId(comment.trainerEmail),
                comment: comment.comment,
                createdAt: daysAgo(comment.daysAgo, 15),
              })),
            },
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
        )
        .exec();
    }

    const [userCount, projectCount, journalCount] = await Promise.all([
      userModel.countDocuments(),
      projectModel.countDocuments(),
      journalModel.countDocuments(),
    ]);
    console.log(
      `[DbSeed] Done: ${userCount} users (${SEED_USERS.filter((u) => u.role === UserRole.TRAINER).length} trainers, ${SEED_USERS.filter((u) => u.role === UserRole.TRAINEE).length} trainees seeded), ${projectCount} projects, ${journalCount} journals`,
    );
    console.log(
      `[DbSeed] Sample password for all accounts: ${SAMPLE_PASSWORD}`,
    );
    for (const seedUser of SEED_USERS) {
      console.log(
        `[DbSeed]   ${seedUser.role.padEnd(7)} ${seedUser.email} active=${seedUser.isActive}`,
      );
    }
  } finally {
    await app.close();
  }
}

void seed().catch((error: unknown) => {
  console.error(
    `[DbSeed] Seeding failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
