# Kvuli

A pnpm monorepo with a Next.js frontend/admin and a NestJS backend API,
sharing one Drizzle/Neon Postgres schema.

## Structure

```
apps/
  web/        Next.js app (marketing site + admin panel), next-auth
  api/        NestJS backend API — Drizzle (via @kvuli/database) + Upstash Redis
packages/
  database/   Shared Drizzle schema + Neon Postgres client (@kvuli/database)
```

## Getting started

Install dependencies for the whole workspace from the repo root:

```bash
pnpm install
pnpm --filter @kvuli/database run build   # compile the shared package first
```

Run an individual app:

```bash
pnpm dev:web     # Next.js on http://localhost:3000
pnpm dev:api     # NestJS on http://localhost:4000
```

Run both at once:

```bash
pnpm dev
```

Each package/app reads its own `.env.local` — these are gitignored:

- `apps/web/.env.local`
- `apps/api/.env.local` — `PORT`, `CORS_ORIGIN`, `DATABASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- `packages/database/.env.local` — `DATABASE_URL` (used by the `db:*` scripts below)

Upstash Redis is optional infra: if the two `UPSTASH_REDIS_REST_*` vars are
unset, `apps/api` still boots — Redis-dependent features just report
`not_configured` (see `GET /health`) instead of the app crashing.

## Database (Drizzle + Neon, shared via `packages/database`)

Both apps import the schema and client from `@kvuli/database` rather than
declaring their own — change the schema once, in `packages/database/src/schema`,
and rebuild the package (`pnpm --filter @kvuli/database run build`) so the
compiled `dist/` output both apps consume picks it up.

```bash
pnpm db:generate   # drizzle-kit generate
pnpm db:migrate    # drizzle-kit migrate
pnpm db:studio     # drizzle-kit studio
```

## Deploying

- `apps/web` deploys as a standard Next.js app (e.g. Vercel).
- `apps/api` builds with `pnpm --filter @kvuli/api run build` and runs with `node apps/api/dist/main.js`.
- Build `packages/database` before either app in CI/deploy — both depend on its `dist/` output.
