# Alcodist Academy Backend

> A production-oriented learning and mentorship platform where trainees work through learning activities, record their progress, and receive trainer oversight.

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/muthomi101/academy-backend/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/muthomi101/academy-backend/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/coverage-43.93%25-orange)](#development-commands)

## About

Alcodist Academy is a learning platform for junior engineers. Trainees sign in, work on learning activities, and record their progress. Trainers can oversee trainees, review their submitted learning journals, and provide feedback.

This backend is the production-oriented API behind that experience. It supports authentication, role-aware access, trainee profiles, journal submissions, trainer oversight, and MongoDB persistence.

> This is the platform trainees use to learn and log activity. It is not a teaching codebase whose primary product is instruction in software engineering, though the project is built with maintainable engineering practices.

## Product workflow

1. A trainee registers and signs in. Trainer accounts are seeded or bootstrapped (see [Seed sample data](#seed-sample-data-optional) and [Deployment Notes](#deployment-notes)) — public registration always creates a trainee.
2. A trainer oversees trainee accounts and can activate trainees.
3. Trainees record their learning progress in dated journals.
4. Trainers review trainee journals, see progress summaries, and add comments.

The broader product direction is to let trainers assign learning tasks and let trainees complete and submit them. In the current API implementation, the trainee activity log is represented by journals; a complete task-assignment and task-submission workflow is not yet exposed by the controllers.

## Features

### Authentication and roles

- Email/password authentication with bcrypt password hashing
- JWT bearer tokens (default one-day expiration, configurable via `JWT_EXPIRES_IN`)
- Separate trainee and trainer roles
- JWT authentication and role-based guards
- Inactive users are prevented from logging in
- Password reset verified by email + phone, with lockout after repeated failures
- Per-IP rate limiting on the auth endpoints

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
- Dockerized deployment with health-gated startup, interactive Scalar/OpenAPI reference, and GitHub Actions CI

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
| Security | Helmet headers, `@nestjs/throttler` rate limiting |
| Validation | class-validator, class-transformer |
| Configuration | @nestjs/config (profile-based MongoDB switch) |
| API documentation | OpenAPI via `@nestjs/swagger`, Scalar reference UI |
| Containerization | Docker, Docker Compose (app + MongoDB, health-gated) |
| Testing / CI | Jest, ts-jest, Supertest, GitHub Actions |

## Architecture

```text
src/
├── main.ts                 # Bootstrap, validation, CORS, and database startup
├── app.module.ts           # Root module and feature registration
├── config/                 # MongoDB profile switch, OpenAPI/Scalar setup
├── common/                 # Shared DTOs (e.g. API error response)
├── auth/                   # Login, password reset, JWT strategy, and role guards
├── users/                  # User persistence, registration, and profiles
├── trainees/               # Trainee dashboard, profile, and journal routes
├── trainers/               # Trainer oversight and journal review routes
├── journals/               # Journal service, DTOs, and schemas
├── projects/               # Project schemas
├── scripts/                # Database migration, seeding, and trainer bootstrap
└── health/                 # Health endpoints and tests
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

## Key Engineering Decisions

- **Revocable JWTs over purely stateless tokens.** Each request re-checks the account (`isActive`, current role, `tokenVersion`), and password resets bump `tokenVersion`. Deactivation, role changes, and resets therefore revoke outstanding tokens immediately instead of at expiry — at the cost of one indexed user lookup per authenticated request.
- **Document model aligned to access patterns.** Journals embed trainer comments (capped at 500, appended with an atomic `findOneAndUpdate` so concurrent comments can't race past the cap); journal history is backed by a `{trainee, date, createdAt}` compound index, and trainer summaries use a single aggregation rather than per-trainee queries.
- **Security defaults enforced in code, not checklists.** Configuration fails fast (unsupported Mongo profile, missing/placeholder/short production JWT secret), DTO validation whitelists fields and rejects undeclared ones, auth failures are generic, and password-reset verification is throttled per IP with a per-account lockout.
- **Indexes are migrations, not startup side-effects.** Production runs with `autoIndex` off; `npm run db:migrate` owns the index lifecycle and is run before deploying schema changes (see Deployment Notes), keeping production schema changes explicit and reviewable.

## Getting Started

### Prerequisites

- Node.js 22 or later and npm
- Git
- Docker with Compose — recommended for running MongoDB locally (or any MongoDB 7 reachable at `MONGO_URI_LOCAL`)

### Quick start (local development)

App runs on your host with hot reload; only MongoDB runs in Docker — the pragmatic day-to-day setup:

```bash
git clone https://github.com/muthomi101/academy-backend.git
cd academy-backend
npm ci                     # reproducible install from the lockfile (or: npm install)
cp .env.example .env       # local profile + placeholder JWT secret are fine for dev
docker compose up -d mongo # database only
npm run start:dev
```

The application listens on `http://localhost:3000`. Open the interactive API reference at `http://localhost:3000/api/reference` to try the endpoints.

### Full Docker stack (production-like)

```bash
cp .env.example .env   # set a strong JWT_SECRET — Compose requires it
docker compose up --build
```

The backend starts only after MongoDB reports healthy, and serves the same production build as `npm run start:prod`. Scalar docs stay off in production; opt in locally with `API_DOCS_ENABLED=true docker compose up -d backend`. Stop everything with `docker compose down` (the data volume is kept).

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
| `MONGO_PROFILE` | No | unset (falls back to `MONGO_URI`) | Database switch: `local` (Docker) or `prod` (Atlas). `.env.example` sets `local` |
| `MONGO_URI_LOCAL` | Yes when `MONGO_PROFILE=local` | — | Local MongoDB connection string |
| `MONGO_URI_PROD` | Yes when `MONGO_PROFILE=prod` | — | Atlas (production) connection string |
| `MONGO_URI` | Yes when `MONGO_PROFILE` is unset | — | Legacy fallback connection string |
| `JWT_SECRET` | Yes | — | Required — the app refuses to start without it. In production it must be at least 32 characters and not the example placeholder |
| `JWT_EXPIRES_IN` | No | `1d` | Access token lifetime (e.g. `15m`, `1d`) |
| `JWT_ISSUER` | No | `alcodist-academy` | Token `iss` claim, verified on every request |
| `JWT_AUDIENCE` | No | `alcodist-academy-api` | Token `aud` claim, verified on every request |
| `CORS_ORIGINS` | No | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `API_PREFIX` | No | `api` | Global route prefix |
| `NODE_ENV` | No | `development` | Reported by the health endpoint |
| `PORT` | No | `3000` | HTTP port |
| `TRUST_PROXY` | No | unset | Set (e.g. `1`) only behind a trusted reverse proxy, so rate limiting sees real client IPs |
| `API_DOCS_ENABLED` | No | `true` outside production, `false` in production | Serve the Scalar API reference (`/<API_PREFIX>/reference`) and OpenAPI JSON (`/<API_PREFIX>/openapi.json`) |
| `TRAINER_NAME`, `TRAINER_EMAIL`, `TRAINER_PASSWORD` | Only for `db:create-trainer` | — | First-trainer bootstrap details (see [Deployment Notes](#deployment-notes)) |

Example local `.env`:

```dotenv
MONGO_PROFILE=local
MONGO_URI_LOCAL=mongodb://127.0.0.1:27017/academy-backend
MONGO_URI_PROD=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
JWT_SECRET=replace-with-a-long-random-secret
PORT=3000
```

Start the local database with Docker (`docker compose up -d mongo`), then run the app. To switch to Atlas (production) either set `MONGO_PROFILE=prod` in `.env`, or override it for a single run without editing files: `MONGO_PROFILE=prod npm run start:dev`.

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
| `GET` | `/health/live` | Liveness — process up, no database check |
| `GET` | `/health` | Readiness — checks MongoDB connectivity (503 when down) |

The routes above reflect the current controller implementation. Task assignment and task-submission routes are not listed because they are not currently exposed by the API.

## Development Commands

```bash
# App (host)
npm run start:dev        # Start with watch mode
npm run build            # Compile the application
npm run start:prod       # Run the production build (after npm run build)
npm run format           # Format source and test files
npm run lint             # Lint and automatically fix TypeScript files
npm test                 # Run unit tests
npm run test:watch       # Unit tests in watch mode
npm run test:cov         # Run tests with coverage (67% statements; CI enforces global floors, see package.json)
npm run test:e2e         # Run end-to-end tests (needs MongoDB on 127.0.0.1:27017)

# Docker
docker compose up -d mongo   # Database only (for host-based development)
docker compose up --build    # Full stack: MongoDB + backend
docker compose down          # Stop containers (data volume is kept)

# Database scripts (local profile unless noted)
npm run db:migrate           # Sync indexes to the schemas
npm run db:seed              # Seed sample accounts/data (see seed-accounts.txt)
npm run db:create-trainer    # Bootstrap the first trainer (TRAINER_* env vars)
```

## Security Notes

- Passwords are hashed with bcrypt before persistence; password reset revokes outstanding tokens.
- JWTs are sent using the Authorization Bearer scheme, expire after the configured lifetime (default one day), and are verified for issuer and audience. Password-reset requests are rate-limited with account lockout after repeated failures.
- JWT and role guards protect trainee and trainer route groups.
- The global `ValidationPipe` whitelists DTO fields and rejects undeclared ones (`forbidNonWhitelisted`), so unknown request fields fail validation instead of being silently dropped.
- Auth endpoints are rate-limited per IP, and responses carry standard security headers (Helmet).
- The application validates database availability before listening for requests.

For deployment, use strong managed secrets, HTTPS, restrictive CORS origins, database backups, rate limiting, monitoring, and a reviewed account recovery process. Do not treat this README as a substitute for a deployment-specific security review.

## Deployment Notes

- Take a backup/snapshot (Atlas PITR) first, then run `npm run db:migrate` against production **before** starting the new code — from a host/CI checkout with the prod env, or `node dist/scripts/db-migrate.js` inside the image (the npm script needs devDependencies). It syncs indexes to the schemas (dropping undeclared ones) and fails fast on duplicate emails/project names without changing anything.
- Registration only creates inactive trainees. Bootstrap the first trainer with `TRAINER_EMAIL=... TRAINER_PASSWORD=... TRAINER_NAME=... npm run db:create-trainer`.
- In production set `NODE_ENV=production` (disables startup index builds; `JWT_SECRET` must be ≥32 chars and not the example placeholder), `CORS_ORIGINS` to the frontend origin(s), and `TRUST_PROXY=1` when behind a reverse proxy.
- Enable database backups and verify a restore; ship logs out of the container and alert on `/api/health` and 5xx responses.

## Known Limitations

- Per-IP throttling and password-reset lockout are stored in memory per process: they reset on restart and are not shared across replicas. This suits the current single-instance deployment; move to a shared store (e.g. Redis) before scaling out.
- `seed-accounts.txt` contains sample credentials for **local development only**. The seed script refuses non-local database hosts, but never reuse these passwords anywhere else.
- The `projects` schema exists for seed/migration data, but there is no projects or task-assignment API yet (see Roadmap).
- Coverage floors are global minimums (see Development Commands), not a quality target: scripts, DTOs, and module files contribute little unit coverage.
- Production indexes are managed by `npm run db:migrate` (`autoIndex` is off in production) — run it before deploying schema changes, as noted in Deployment Notes.

## Roadmap

- Add an explicit trainer task-assignment workflow.
- Allow trainees to view assigned tasks and submit task completions.
- Link activity and submissions to assigned tasks for clearer progress tracking.
- Expand automated coverage for authentication and role-protected workflows.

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
npm run test:e2e
npm run build
```

## License

This project is available under the [MIT License](LICENSE).
