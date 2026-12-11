# Alcodist Academy Backend

> A production-oriented learning and mentorship platform where trainees work through learning activities, record their progress, and receive trainer oversight.

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## About

Alcodist Academy is a learning platform for junior engineers. Trainees sign in, work on learning activities, and record their progress. Trainers can oversee trainees, review their submitted learning journals, and provide feedback.

This backend is the production-oriented API behind that experience. It supports authentication, role-aware access, trainee profiles, journal submissions, trainer oversight, and MongoDB persistence.

> This is the platform trainees use to learn and log activity. It is not a teaching codebase whose primary product is instruction in software engineering, though the project is built with maintainable engineering practices.

## Product workflow

1. A trainee or trainer registers and signs in.
2. A trainer oversees trainee accounts and can activate trainees.
3. Trainees record their learning progress in dated journals.
4. Trainers review trainee journals, see progress summaries, and add comments.

The broader product direction is to let trainers assign learning tasks and let trainees complete and submit them. In the current API implementation, the trainee activity log is represented by journals; a complete task-assignment and task-submission workflow is not yet exposed by the controllers.

## Features

### Authentication and roles

- Email/password authentication with bcrypt password hashing
- JWT bearer tokens with one-day expiration
- Separate trainee and trainer roles
- JWT authentication and role-based guards
- Inactive users are prevented from logging in

### Trainee activity

- Trainee dashboard with profile and journal summary
- Dated journal creation, with future-dated submissions rejected
- Journal history for tracking learning activity
- Profile updates for institution, admission number, skills, projects, and phone

### Trainer oversight

- List trainees and activate trainee accounts
- View a trainee's journal submissions
- Comment on a journal
- See trainee dashboard summaries, including journal counts and latest submission

### Platform foundations

- Modular NestJS application structure
- MongoDB persistence through Mongoose
- DTO validation with a global validation pipe
- Startup checks for MongoDB connectivity
- Health module and Jest testing setup

## Technology Stack

| Area | Technology |
|---|---|
| Language | TypeScript 5.9 |
| Runtime | Node.js |
| Framework | NestJS 11 |
| Database | MongoDB |
| ODM | Mongoose 9 |
| Authentication | Passport, Passport JWT, JWT |
| Password hashing | bcrypt |
| Validation | class-validator, class-transformer |
| Configuration | @nestjs/config |
| Testing | Jest, ts-jest, Supertest |

## Architecture

```text
src/
├── main.ts                 # Bootstrap, validation, CORS, and database startup
├── app.module.ts           # Root module and feature registration
├── auth/                   # Login, JWT strategy, and role guards
├── users/                  # User persistence, registration, and profiles
├── trainees/               # Trainee dashboard, profile, and journal routes
├── trainers/               # Trainer oversight and journal review routes
├── journals/               # Journal service, DTOs, and schemas
├── projects/               # Project schemas
└── health/                 # Health endpoint and tests
```

### Request lifecycle

```text
HTTP request
    │
    ▼
Controller ──► JWT authentication ──► Role authorization
    │
    ▼
DTO validation ──► Feature service ──► Mongoose ──► MongoDB
```

`AppModule` loads configuration, connects to MongoDB, and registers the domain modules. Controllers define HTTP routes; services contain feature operations; Mongoose schemas define persisted data; and guards protect authenticated, role-specific endpoints.

## Getting Started

### Prerequisites

- Node.js 22 or later
- npm
- MongoDB (local or hosted)

### Install

```bash
git clone https://github.com/muthomi101/academy-backend.git
cd academy-backend
npm install
```

Create a `.env` file in the project root (see [Configuration](#configuration)), then start the development server:

```bash
npm run start:dev
```

By default, the application listens on `http://localhost:3000`.

### Seed sample data (optional)

```bash
docker compose up -d mongo   # local MongoDB, if not already running
npm run db:seed
```

Then log in with the sample trainer/trainee accounts listed in [`seed-accounts.txt`](seed-accounts.txt) — via `POST /api/auth/login` or the Scalar reference's **Authorize** button — to try the endpoints right away. These are sample credentials for localhost only; never reuse them on real accounts (the seed script also refuses to run against production).

### Production build

```bash
npm run build
npm run start:prod
```

## Configuration

| Variable | Required | Default | Description |
|---|---:|---|---|
| `MONGO_PROFILE` | No | `local` if set in `.env` | Database switch: `local` (Docker) or `prod` (Atlas) |
| `MONGO_URI_LOCAL` | Yes when `MONGO_PROFILE=local` | — | Local MongoDB connection string |
| `MONGO_URI_PROD` | Yes when `MONGO_PROFILE=prod` | — | Atlas (production) connection string |
| `MONGO_URI` | Yes when `MONGO_PROFILE` is unset | — | Legacy fallback connection string |
| `JWT_SECRET` | Yes for secure deployment | — | Secret for signing and validating JWTs |
| `JWT_EXPIRES_IN` | No | `1d` | Access token lifetime (e.g. `15m`, `1d`) |
| `JWT_ISSUER` | No | `alcodist-academy` | Token `iss` claim, verified on every request |
| `JWT_AUDIENCE` | No | `alcodist-academy-api` | Token `aud` claim, verified on every request |
| `CORS_ORIGINS` | No | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `API_PREFIX` | No | `api` | Global route prefix |
| `NODE_ENV` | No | `development` | Reported by the health endpoint |
| `PORT` | No | `3000` | HTTP port |
| `TRUST_PROXY` | No | unset | Set (e.g. `1`) only behind a trusted reverse proxy, so rate limiting sees real client IPs |
| `API_DOCS_ENABLED` | No | `true` outside production, `false` in production | Serve the Scalar API reference (`/<API_PREFIX>/reference`) and OpenAPI JSON (`/<API_PREFIX>/openapi.json`) |

Example local `.env`:

```dotenv
MONGO_PROFILE=local
MONGO_URI_LOCAL=mongodb://127.0.0.1:27017/academy-backend
MONGO_URI_PROD=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
JWT_SECRET=replace-with-a-long-random-secret
PORT=3000
```

Start the local database with Docker (`docker compose up -d mongo`), then run the app. To switch to Atlas (production) either set `MONGO_PROFILE=prod` in `.env`, or override it for a single run without editing files: `MONGO_PROFILE=prod npm run start:dev`. The OpenCode MongoDB MCP server reads the same `MONGO_PROFILE` switch from the project `.env`.

The application exits when no MongoDB URI can be resolved for the active profile or the database connection fails. Configure a strong `JWT_SECRET` in every environment. Do not use real credentials in committed files.

## API Overview

### Interactive API reference (Scalar)

Start the app (`npm run start:dev`) and open **http://localhost:3000/api/reference** — every endpoint below is documented there with request/response schemas, examples, errors, and a copyable cURL snippet per operation, and can be sent directly from the page ("Try it"). The machine-readable OpenAPI document is served at `http://localhost:3000/api/openapi.json`.

Typical testing flow: `POST /api/users/register` → a trainer activates the trainee (`POST /api/trainer/activate/:traineeId`) → `POST /api/auth/login` returns a Bearer token → click **Authorize** in Scalar, paste the token, and protected endpoints (including their cURL snippets) send it automatically.

Docs are enabled by default outside production; set `API_DOCS_ENABLED=true` to serve them in production too. With Docker Compose the backend runs with `NODE_ENV=production` and docs off — opt in locally with `API_DOCS_ENABLED=true docker compose up -d backend`, then open `http://localhost:3000/api/reference`.

Authenticated endpoints expect:

```http
Authorization: Bearer <access_token>
```

### Authentication and users

| Method | Route | Access | Purpose |
|---|---|---|---|
| `POST` | `/auth/login` | Public | Sign in and receive an access token |
| `POST` | `/auth/reset-password` | Public | Reset password after verifying the email + phone number on file (rate-limited) |
| `POST` | `/users/register` | Public | Register an account |

### Trainee

Base path: `/trainee` — requires the trainee role.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/dashboard` | View trainee profile and journal summary |
| `POST` | `/journal` | Submit a learning journal |
| `PUT` | `/profile` | Update profile details |

### Trainer

Base path: `/trainer` — requires the trainer role.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/trainees` | List trainees |
| `POST` | `/activate/:traineeId` | Activate a trainee account |
| `GET` | `/journals/:traineeId` | Review a trainee's journals |
| `POST` | `/journals/:journalId/comment` | Add a comment to a journal |
| `GET` | `/dashboard` | View trainee and journal summaries |

### Health

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/health` | Check application health |

The routes above reflect the current controller implementation. Task assignment and task-submission routes are not listed because they are not currently exposed by the API.

## Development Commands

```bash
npm run start:dev  # Start with watch mode
npm run build      # Compile the application
npm run format     # Format source and test files
npm run lint       # Lint and automatically fix TypeScript files
npm test           # Run unit tests
npm run test:cov   # Run tests with coverage
npm run test:e2e   # Run end-to-end tests
```

## Security Notes

- Passwords are hashed with bcrypt before persistence.
- JWTs are sent using the Authorization Bearer scheme and expire after one day.
- JWT and role guards protect trainee and trainer route groups.
- The global `ValidationPipe` uses `whitelist: true` to remove undeclared DTO properties.
- The application validates database availability before listening for requests.

For deployment, use strong managed secrets, HTTPS, restrictive CORS origins, database backups, rate limiting, monitoring, and a reviewed account recovery process. Do not treat this README as a substitute for a deployment-specific security review.

## Deployment Notes

- Take a backup/snapshot (Atlas PITR) first, then run `npm run db:migrate` against production **before** starting the new code — from a host/CI checkout with the prod env, or `node dist/scripts/db-migrate.js` inside the image (the npm script needs devDependencies). It syncs indexes to the schemas (dropping undeclared ones) and fails fast on duplicate emails/project names without changing anything.
- Registration only creates inactive trainees. Bootstrap the first trainer with `TRAINER_EMAIL=... TRAINER_PASSWORD=... TRAINER_NAME=... npm run db:create-trainer`.
- In production set `NODE_ENV=production` (disables startup index builds; `JWT_SECRET` must be ≥32 chars and not the example placeholder), `CORS_ORIGINS` to the frontend origin(s), and `TRUST_PROXY=1` when behind a reverse proxy.
- Enable database backups and verify a restore; ship logs out of the container and alert on `/api/health` and 5xx responses.

## Roadmap

- Add an explicit trainer task-assignment workflow.
- Allow trainees to view assigned tasks and submit task completions.
- Link activity and submissions to assigned tasks for clearer progress tracking.
- Expand automated coverage for authentication and role-protected workflows.
- Add API contract documentation and deployment health/readiness guidance.

## Contributing

Contributions that improve the learning workflow, reliability, security, and maintainability are welcome.

1. Create a feature branch from `master`.
2. Keep controllers focused on HTTP concerns and put domain operations in services.
3. Validate request inputs with DTOs.
4. Protect sensitive endpoints with authentication and role guards.
5. Add or update tests for behavior changes.
6. Run the relevant checks before opening a pull request.

```bash
npm run format
npm run lint
npm test
npm run build
```

## License

This project is available under the [MIT License](LICENSE).
