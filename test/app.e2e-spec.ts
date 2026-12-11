import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import type { Server } from 'net';
import { AppModule } from './../src/app.module';

describe('Alcodist Academy API (e2e)', () => {
  let app: INestApplication;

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
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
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

  it('exposes health status or a service-unavailable response', async () => {
    const response = await request(app.getHttpServer() as Server).get(
      '/api/health',
    );
    expect([200, 503]).toContain(response.status);
  });
});
