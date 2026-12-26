# Flashcards Hebrew

A Hebrew flashcards app with verb practice, deck management, and spaced-review flows.

The project is a pnpm monorepo containing a React/Vite frontend and an Express API backed by PostgreSQL.

## Prerequisites

- Node.js 24
- pnpm 10 or newer
- PostgreSQL 14 or newer

Enable pnpm through Corepack if it is not already installed:

```bash
corepack enable
corepack prepare pnpm@latest --activate
```

PostgreSQL must be running and available through a connection string such as:

```text
postgresql://postgres:postgres@localhost:5432/flashcards_hebrew
```

## Install

From the repository root:

```bash
pnpm install
```

## Configure

The API requires a PostgreSQL connection string. Set the environment variables in each terminal that will run a process.

Create a local database:

```bash
createdb flashcards_hebrew
```

Then push the Drizzle schema:

```bash
DATABASE_URL='postgresql://postgres:postgres@localhost:5432/flashcards_hebrew' \
pnpm --filter @workspace/db run push
```

Adjust the user, password, and host to match your PostgreSQL installation.

## Run locally

Open two terminals in the repository root.

### 1. Start the API

```bash
DATABASE_URL='postgresql://postgres:postgres@localhost:5432/flashcards_hebrew' \
DEV_BYPASS_AUTH=true \
PORT=3001 \
pnpm --filter @workspace/api-server run dev
```

The API will be available at `http://localhost:3001`. The health check is:

```bash
curl http://localhost:3001/api/healthz
```

`DEV_BYPASS_AUTH=true` enables a local development user. It only takes effect when `REPL_ID` is unset.

### 2. Start the frontend

```bash
PORT=5173 \
BASE_PATH=/ \
pnpm --filter @workspace/flashcards run dev
```

Open `http://localhost:5173`.

Vite proxies `/api` requests to `http://localhost:3001`, so keep the API running on port 3001.

## Data initialization

When the API starts, it checks for existing data and seeds:

- The "Hebrew Essentials" sample deck and cards
- Verb records, when a verb seed source is available

Seeding does not overwrite existing decks or verbs.

## Useful commands

Run from the repository root:

```bash
# Full typecheck
pnpm run typecheck

# Typecheck and build every package
pnpm run build

# Push database schema changes
DATABASE_URL='postgresql://postgres:postgres@localhost:5432/flashcards_hebrew' \
pnpm --filter @workspace/db run push

# Regenerate API client and Zod schema code
pnpm --filter @workspace/api-spec run codegen

# Start only the API
DATABASE_URL='postgresql://postgres:postgres@localhost:5432/flashcards_hebrew' \
DEV_BYPASS_AUTH=true PORT=3001 \
pnpm --filter @workspace/api-server run dev

# Start only the frontend
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/flashcards run dev
```

## Production-style builds

Build the workspace:

```bash
pnpm run build
```

Build artifacts are written to package-specific `dist` directories. The API build requires `DATABASE_URL`, `PORT`, and all runtime environment variables described above.

## Project structure

- `artifacts/flashcards/` - React/Vite frontend
- `artifacts/api-server/` - Express API
- `lib/db/` - Drizzle PostgreSQL schema and database connection
- `lib/api-spec/` - OpenAPI source and code generation configuration
- `lib/api-client-react/` - Generated React API client
- `lib/api-zod/` - Generated Zod schemas
- `lib/replit-auth-web/` - Replit authentication helpers

## Stack

- pnpm workspaces
- React 19 and Vite
- Express 5
- PostgreSQL and Drizzle ORM
- Zod and Orval
- TypeScript

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `PORT` | Yes | Port for the API or Vite server |
| `BASE_PATH` | Frontend only | Vite base path; use `/` locally |
| `DEV_BYPASS_AUTH` | No | Set to `true` to use the local development user |
| `REPL_ID` | No | Replit environment identifier; prevents local auth bypass |
| `ISSUER_URL` | No | OIDC issuer; defaults to `https://replit.com/oidc` |
| `LOG_LEVEL` | No | Pino log level; defaults to `info` |
