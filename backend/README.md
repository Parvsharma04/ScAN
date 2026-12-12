# ScAN API

NestJS + Prisma + PostgreSQL backend for the ScAN app.

## Run locally

```bash
cp .env.example .env          # set DATABASE_URL and JWT_SECRET (+ GROQ_API_KEY for recipes)
pnpm install                  # also generates the Prisma client
pnpm db:migrate               # apply migrations
pnpm start:dev                # http://localhost:3000/health
```

No Postgres? `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=scan postgres:16`

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm start:dev` | Run with reload |
| `pnpm build` / `pnpm start:prod` | Build to `dist/` and run it |
| `pnpm db:migrate` | Apply migrations (production-safe) |
| `pnpm db:migrate:dev` | Create a new migration after editing `prisma/schema.prisma` |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | Checks run in CI |

## API

All routes except `/health`, `/auth/register`, `/auth/login`, `/auth/guest` need `Authorization: Bearer <token>`.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | `{ status, database }` |
| POST | `/auth/guest` | Try the app without an account → `{ token, user }` |
| POST | `/auth/register`, `/auth/login` | `{ email, password }` → `{ token, user }` |
| POST | `/auth/upgrade` | Turn the current guest into a real account (keeps their data) |
| GET / PATCH / DELETE | `/auth/me`, `/auth/preferences` | Profile, diet/allergies/household/cuisines, delete account and all data |
| GET / POST | `/pantry` | List (soonest expiry first) / add. Adding the same name merges |
| PATCH / DELETE | `/pantry/:id` | Edit / remove (returns the item so the app can Undo) |
| POST | `/scan/barcode` | `{ barcode }` → `{ found, suggestion: { name, quantity, unit }, product }` |
| POST | `/recipes/suggestions` | `{ mealType?, refresh? }` → recipes ranked by expiring items used, then fewest missing |
| GET | `/recipes/:id`, `/recipes/favorites` | Detail / saved |
| POST / DELETE | `/recipes/:id/favorite` | Save / unsave (idempotent) |
| GET | `/shopping` | `{ items }` |
| POST | `/shopping/items`, `/shopping/items/bulk` | Add one `{ name, quantity? }` or many `{ names }` (duplicates skipped) |
| PATCH / DELETE | `/shopping/items/:id` | Edit, tick, remove |
| DELETE | `/shopping/checked` | Clear ticked items |
| POST | `/shopping/checked/to-pantry` | "I bought these" – move ticked items to the pantry |

## How recipes stay safe and fresh

- The LLM (Groq, falling back to Gemini) is asked for real recipes that use expiring items first.
- Every recipe is then checked **in code** against the user's allergies and diet
  (`src/common/allergens.ts`); anything that fails is dropped. The app still tells users to check labels.
- Results are cached for 7 days per pantry + preferences, and each response re-checks
  have/missing against the *current* pantry.

## Deploy

`Dockerfile` builds a production image that runs migrations on start. The release workflow
publishes it to `ghcr.io/<owner>/scan-backend`. Any host that runs containers works
(Render, Railway, Fly.io); set the variables from `.env.example`.
