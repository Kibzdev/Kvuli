# Kvuli

A pnpm monorepo with a Next.js frontend/admin and a NestJS backend API.

## Structure

```
apps/
  web/   Next.js app (marketing site + admin panel), still owns Drizzle/Postgres access and next-auth
  api/   NestJS backend API (scaffolded, not yet wired to the database/auth)
```

## Getting started

Install dependencies for the whole workspace from the repo root:

```bash
pnpm install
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

Each app reads its own `.env.local` (`apps/web/.env.local`, `apps/api/.env.local`) — these are gitignored.

## Database (Drizzle, lives under `apps/web`)

```bash
pnpm db:generate   # drizzle-kit generate
pnpm db:migrate    # drizzle-kit migrate
pnpm db:studio     # drizzle-kit studio
```

## Deploying

- `apps/web` deploys as a standard Next.js app (e.g. Vercel).
- `apps/api` builds with `pnpm --filter @kvuli/api run build` and runs with `node apps/api/dist/main.js`.
