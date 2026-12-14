# academy-backend

Repo-specific facts only; the global AGENTS.md applies unchanged.

## Stack
- NestJS 11 + TypeScript on Node >=22 / npm >=10 (`engines` in package.json)
- MongoDB 7 via Mongoose; Passport JWT auth; bcrypt password hashing
- DTO validation via class-validator/class-transformer + global validation pipe
- OpenAPI via @nestjs/swagger with Scalar reference UI; Docker deployment

## Commands
- Install: `npm ci`
- Dev: `npm run start:dev`
- Build: `npm run build`
- Lint (CI check-only): `npx eslint "{src,apps,libs,test}/**/*.ts"`
  Note: `npm run lint` passes `--fix` and rewrites files — not a check-only gate
- Format: `npm run format` (Prettier, `src/` and `test/` only)
- Unit tests: `npm test` (Jest, colocated `*.spec.ts` under `src/`)
- Coverage: `npm run test:cov` (global thresholds in `package.json`: statements/lines 60%, branches 50%, functions 55%)
- E2E: `npm run test:e2e` (config in `test/jest-e2e.json`; needs MongoDB)
- DB scripts: `npm run db:migrate`, `npm run db:seed`, `npm run db:create-trainer`
  (`src/scripts/`); confirm the active Mongo profile before running any of these

## Layout
- `src/main.ts` bootstrap, `src/app.module.ts` root module
- `src/auth/` JWT/roles/password-reset; `src/users/` persistence and profiles
- `src/trainees/`, `src/trainers/`, `src/journals/`, `src/projects/` domain features
- `src/config/` Mongo profile switch + OpenAPI/Scalar setup
- `src/common/dto/` shared DTOs; `src/health/` health endpoints
- `test/` E2E specs only; unit specs live beside the code under `src/`

## Conventions
- Prettier: single quotes, trailing commas (`all`)
- ESLint: typescript-eslint recommendedTypeChecked + Prettier plugin
- Request flow: controller -> JWT auth -> role guard -> DTO validation ->
  service -> Mongoose schema/model

## Sensitive paths — map the global ask-first categories to this repo
- `src/auth/**` (auth/security)
- `src/config/mongo.config.ts` and Mongo/JWT env keys in `.env.example`
- `src/scripts/**` (migration/seed/bootstrap)
- `Dockerfile`, `docker-compose.yml`, `.github/workflows/**` (deploy/CI)
- `seed-accounts.txt` — never read, edit, commit, or share its contents
  unless the user explicitly asks about that file

## CI facts
`.github/workflows/ci.yml` runs on push and PRs with a `mongo:7` service:
`npm ci` -> check-only ESLint -> build -> `npm run test:cov` -> Docker build -> E2E.
