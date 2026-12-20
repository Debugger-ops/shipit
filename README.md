# ShipIt

Guided, branch-specific B.Tech projects that end in a verifiable public portfolio.

Students pick a project (CSE/IT, ECE, EEE, Mechanical, Civil), work through 5 milestones with measurable outcomes, log what they learned, link a repo that ShipIt verifies against GitHub, and get a README template, a resume-bullet template, and a public page at `/u/<username>` with streaks, badges and a share card.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
```

Data is stored in a local SQLite file (`./shipit.db`, created and migrated on first request).

```bash
npm run check        # typecheck + tests
npm test             # 87 tests; uses node:sqlite so no native build is needed
```

## Production

```bash
cp .env.example .env     # set AUTH_SECRET (openssl rand -base64 32) and SITE_URL (https)
npm run build
AUTH_SECRET=... SITE_URL=https://yourdomain npm start
```

`AUTH_SECRET` is required in production; the app refuses to sign sessions without it.
Put `DATABASE_PATH` on a persistent disk (Fly volume, Railway volume, a VPS). For serverless hosts such as Vercel, swap `lib/db.ts` for a hosted Postgres client, since SQLite files do not persist there.

## Features

- **Catalog**: 23 projects across 5 branches (8 Advanced: Raft KV store, LSM engine, RAG eval, RTOS, EKF, FOC drive, CFD heat sink, seismic frame). Search, branch/level filters, sorting.
- **Progress**: timeline view, editable result notes, completion dates, per-project reset.
- **Gamification**: day streaks, 8 badges, hours shipped, "up next" card (`lib/stats.ts`, pure and tested).
- **Verification**: a repo gets a verified mark only if it is public, owned by the GitHub username on the profile, and pushed to since the project started (`lib/github.ts`). Changing the repo URL clears the mark. Set `GITHUB_TOKEN` to avoid API rate limits.
- **Portfolio**: public page with stats and badges, dynamic OpenGraph image (`/u/<name>/opengraph-image`), sitemap and robots.
- **Security**: login/signup/verify/password rate limits, bcrypt cost 12 with transparent upgrade of old hashes, 72-byte password cap, common-password check, security headers, account deletion, password change.
- **Ops**: versioned SQLite migrations (`PRAGMA user_version`), `/api/health`, GitHub Actions CI (typecheck, tests, build).

## Add a project (the main way to contribute)

Add an entry in `lib/catalog.ts` (`BASE`) or `lib/catalog.advanced.ts`: slug, title, branches, level, hours, pitch, stack, optional `prereqs`, exactly 5 milestones, and a resume bullet with `{placeholders}` for numbers the student must measure. Every milestone should produce something checkable (a plot, a benchmark, a table). `tests/catalog.test.ts` enforces the shape.

## Layout

| Path | Purpose |
|---|---|
| `lib/catalog*.ts` | Project content |
| `lib/db.ts` | SQLite schema, migrations, queries |
| `lib/auth.ts` | JWT cookie sessions |
| `lib/validation.ts`, `lib/ratelimit.ts` | Input rules and rate limiting (pure, unit-tested) |
| `lib/stats.ts` | Streaks, badges, hours, next-up |
| `lib/github.ts` | Repo verification |
| `app/actions.ts` | Server actions |
| `app/u/[username]` | Public portfolio + OG image |
| `tests/` | Vitest suite |

## Known limits / next steps

- Rate limiting is in-memory (per process). With several instances, back `lib/ratelimit.ts` with Redis or Postgres. Behind a proxy, make sure it sets `x-real-ip`/`x-forwarded-for` honestly.
- The GitHub handle on a profile is self-declared, so "verified" proves the repo is public, active and matches the claimed handle, not that the person owns that handle. GitHub OAuth would close this.
- No password reset or email yet.
- Single-node SQLite; move to Postgres to scale horizontally (all queries live in `lib/db.ts` and `app/actions.ts`).
