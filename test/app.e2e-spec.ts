import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import request from 'supertest';
import type { Server } from 'net';
import * as bcrypt from 'bcrypt';
import type { Model } from 'mongoose';
import { AppModule } from './../src/app.module';
import { setupApiDocs } from './../src/config/openapi.config';
import type { Request, Response } from 'express';

// Jest's CJS runtime cannot load @scalar/client-side-rendering (pure ESM),
// which @scalar/nestjs-api-reference requires. Stub the renderer in tests;
// the real Scalar page is covered by manual/terminal verification.
jest.mock('@scalar/nestjs-api-reference', () => ({
  apiReference:
    (options: { pageTitle?: string }) => (_req: Request, res: Response) => {
      res
        .status(200)
        .send(
          `<html><head><title>${options.pageTitle ?? 'API Reference'}</title></head></html>`,
        );
    },
}));
import { User, UserRole } from './../src/users/schemas/user.schema';

const TRAINEE_EMAIL = 'e2e-trainee@example.com';
const TRAINER_EMAIL = 'e2e-trainer@example.com';
const E2E_PASSWORD = 'e2e-password-123';

describe('Alcodist Academy API (e2e)', () => {
  let app: INestApplication;
  let traineeId: string;
  let journalId: string;
  // Login attempts are throttled per IP (5/min), so trainee tests share
  // one cached token instead of logging in again per test.
  let traineeAccessToken: string | undefined;
  const loginTrainee = async (): Promise<string> => {
    if (traineeAccessToken) return traineeAccessToken;
    const login = await request(app.getHttpServer() as Server)
      .post('/api/auth/login')
      .send({ email: TRAINEE_EMAIL, password: E2E_PASSWORD })
      .expect(201);
    traineeAccessToken = (login.body as unknown as { accessToken: string })
      .accessToken;
    expect(traineeAccessToken).toBeDefined();
    return traineeAccessToken;
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret-at-least-32-characters-long';
    process.env.MONGO_PROFILE = 'local';
    process.env.MONGO_URI_LOCAL = 'mongodb://127.0.0.1:27017/academy-test';
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/academy-test';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    setupApiDocs(app);
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    // Seed active accounts directly (registration creates inactive
    // trainees, and trainer activation needs an already-active trainer).
    const userModel = app.get<Model<User>>(getModelToken(User.name));
    const hashedPassword = await bcrypt.hash(E2E_PASSWORD, 12);
    const seedUser = async (name: string, email: string, role: UserRole) => {
      await userModel.updateOne(
        { email },
        {
          $set: {
            name,
            email,
            password: hashedPassword,
            role,
            isActive: true,
            phone: '',
            institution: '',
            admNo: '',
            skills: [],
            projects: [],
          },
        },
        { upsert: true },
      );
    };
    await seedUser('E2E Trainee', TRAINEE_EMAIL, UserRole.TRAINEE);
    await seedUser('E2E Trainer', TRAINER_EMAIL, UserRole.TRAINER);
    const traineeDoc = await userModel
      .findOne({ email: TRAINEE_EMAIL })
      .select('_id')
      .lean();
    traineeId = String(traineeDoc?._id);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('rejects login when credentials are absent', async () => {
    await request(app.getHttpServer() as Server)
      .post('/api/auth/login')
      .send({})
      .expect(400);
  });

  it('rejects public registration that supplies a trainer role', async () => {
    await request(app.getHttpServer() as Server)
      .post('/api/users/register')
      .send({
        name: 'Trainee',
        email: 'trainee@example.com',
        password: 'long-secure-password',
        role: 'trainer',
      })
      .expect(400);
  });

  it('rejects unauthenticated trainer routes', async () => {
    await request(app.getHttpServer() as Server)
      .get('/api/trainer/trainees')
      .expect(401);
  });

  it('rejects a trainee token on trainer routes', async () => {
    const accessToken = await loginTrainee();
    await request(app.getHttpServer() as Server)
      .get('/api/trainer/trainees')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);
  });

  it('rejects a journal dated in the future', async () => {
    const accessToken = await loginTrainee();
    const tomorrow = new Date(Date.now() + 86_400_000)
      .toISOString()
      .slice(0, 10);
    await request(app.getHttpServer() as Server)
      .post('/api/trainee/journal')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: `Future journal ${Date.now()}`,
        description: 'Dated tomorrow; must be rejected.',
        date: tomorrow,
      })
      .expect(403);
  });

  it('rejects login for an inactive (unactivated) trainee', async () => {
    const email = `inactive-${Date.now()}@example.com`;
    await request(app.getHttpServer() as Server)
      .post('/api/users/register')
      .send({ name: 'Inactive Trainee', email, password: E2E_PASSWORD })
      .expect(201);
    await request(app.getHttpServer() as Server)
      .post('/api/auth/login')
      .send({ email, password: E2E_PASSWORD })
      .expect(401);
  });

  it('exposes health status or a service-unavailable response', async () => {
    const response = await request(app.getHttpServer() as Server).get(
      '/api/health',
    );
    expect([200, 503]).toContain(response.status);
  });

  it('trainee logs in, views the dashboard, and submits a journal', async () => {
    const auth = `Bearer ${await loginTrainee()}`;
    const dashboard = await request(app.getHttpServer() as Server)
      .get('/api/trainee/dashboard')
      .set('Authorization', auth)
      .expect(200);
    const dashboardBody = dashboard.body as unknown as {
      trainee: { email: string };
      journalSummary: { totalJournals: number; journals: { title: string }[] };
    };
    expect(dashboardBody.trainee.email).toBe(TRAINEE_EMAIL);

    const journalTitle = `E2E journal ${Date.now()}`;
    const yesterday = new Date(Date.now() - 86_400_000)
      .toISOString()
      .slice(0, 10);
    const created = await request(app.getHttpServer() as Server)
      .post('/api/trainee/journal')
      .set('Authorization', auth)
      .send({
        title: journalTitle,
        description: 'Submitted from the e2e happy-path test.',
        date: yesterday,
      })
      .expect(201);
    journalId = (created.body as unknown as { _id: string })._id;
    expect(journalId).toBeDefined();

    const after = await request(app.getHttpServer() as Server)
      .get('/api/trainee/dashboard')
      .set('Authorization', auth)
      .expect(200);
    const afterBody = after.body as unknown as {
      journalSummary: { totalJournals: number; journals: { title: string }[] };
    };
    expect(afterBody.journalSummary.totalJournals).toBeGreaterThanOrEqual(1);
    expect(
      afterBody.journalSummary.journals.map((journal) => journal.title),
    ).toContain(journalTitle);
  });

  it('trainee updates their profile', async () => {
    const accessToken = await loginTrainee();

    const updated = await request(app.getHttpServer() as Server)
      .put('/api/trainee/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ phone: '+254700000000' })
      .expect(200);
    expect((updated.body as unknown as { phone: string }).phone).toBe(
      '+254700000000',
    );
  });

  it('trainer lists the trainee journals and adds a comment', async () => {
    const login = await request(app.getHttpServer() as Server)
      .post('/api/auth/login')
      .send({ email: TRAINER_EMAIL, password: E2E_PASSWORD })
      .expect(201);
    const { accessToken } = login.body as unknown as {
      accessToken: string;
    };
    const auth = `Bearer ${accessToken}`;

    const journals = await request(app.getHttpServer() as Server)
      .get(`/api/trainer/journals/${traineeId}`)
      .set('Authorization', auth)
      .expect(200);
    const journalList = journals.body as unknown as { _id: string }[];
    expect(journalList.map((journal) => journal._id)).toContain(journalId);

    const commentText = `E2E comment ${Date.now()}`;
    const commented = await request(app.getHttpServer() as Server)
      .post(`/api/trainer/journals/${journalId}/comment`)
      .set('Authorization', auth)
      .send({ comment: commentText })
      .expect(201);
    const comments = (
      commented.body as unknown as {
        comments: { comment: string }[];
      }
    ).comments;
    expect(comments.map((comment) => comment.comment)).toContain(commentText);
  });

  it('resets the trainee password verified by the phone on file', async () => {
    // The profile test above set the trainee phone to +254700000000;
    // the reformatted local variant must verify against it.
    const reset = await request(app.getHttpServer() as Server)
      .post('/api/auth/reset-password')
      .send({
        email: TRAINEE_EMAIL,
        phone: '0700 000-000',
        newPassword: 'reset-e2e-password-1',
      })
      .expect(201);
    expect((reset.body as unknown as { message: string }).message).toBe(
      'Password reset successfully',
    );

    await request(app.getHttpServer() as Server)
      .post('/api/auth/login')
      .send({ email: TRAINEE_EMAIL, password: E2E_PASSWORD })
      .expect(401);
  });

  it('serves an OpenAPI document covering every endpoint', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/openapi.json')
      .expect(200);

    const document = response.body as {
      paths: Record<string, Record<string, unknown>>;
      components: {
        securitySchemes: Record<string, { type: string; scheme: string }>;
      };
      tags: { name: string }[];
    };

    const operations = Object.values(document.paths).reduce(
      (count, path) => count + Object.keys(path).length,
      0,
    );
    expect(operations).toBe(13);
    expect(document.paths['/api/auth/login']).toBeDefined();
    expect(
      document.paths['/api/trainer/journals/{journalId}/comment'],
    ).toBeDefined();
    expect(document.components.securitySchemes['bearerAuth']).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
    expect(document.tags.map((tag) => tag.name)).toEqual(
      expect.arrayContaining(['Auth', 'Trainee', 'Trainer', 'Health']),
    );
  });

  it('serves the Scalar API reference page', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/reference')
      .expect(200);

    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('Alcodist Academy API Reference');
  });
});
