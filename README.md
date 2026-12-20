# ShipIt

Guided, branch-specific B.Tech projects that end in a verifiable public portfolio.

Students pick a project (CSE/IT, ECE, EEE, Mechanical, Civil), work through 5 milestones with measurable outcomes, log what they learned, and get a README template, a resume-bullet template, and a public page at `/u/<username>`.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
```

Data is stored in a local SQLite file (`./shipit.db`, created on first request).

## Production

```bash
cp .env.example .env     # set AUTH_SECRET (openssl rand -base64 32) and SITE_URL (https)
npm run build
AUTH_SECRET=... SITE_URL=https://yourdomain npm start
```

`AUTH_SECRET` is required in production; the app refuses to sign sessions without it.
Put `DATABASE_PATH` on a persistent disk (Fly volume, Railway volume, a VPS). For serverless hosts such as Vercel, swap `lib/db.ts` for a hosted Postgres client, since SQLite files do not persist there.

## Add a project (the main way to contribute)

Edit `lib/catalog.ts` and add an entry to `PROJECTS`: slug, title, branches, level, hours, pitch, stack, 5 milestones, and a resume bullet with `{placeholders}` for numbers the student must measure. Every milestone should produce something checkable (a plot, a benchmark, a table).

## Layout

| Path | Purpose |
|---|---|
| `lib/catalog.ts` | Project content |
| `lib/db.ts` | SQLite schema + queries |
| `lib/auth.ts` | JWT cookie sessions |
| `app/actions.ts` | Server actions (signup, login, progress, profile) |
| `app/u/[username]` | Public portfolio |

## Known limits / next steps

- No rate limiting on login yet (add before public launch).
- No password reset or email; consider GitHub OAuth.
- Single-node SQLite; move to Postgres to scale horizontally.
# shipit
# shipit
