# Support Ticket & SLA Tracker

A full-stack support desk that lets customers create tickets and lets agents assign, respond to, and resolve them. It is built as a schema-first GraphQL API with a React dashboard.

## Architecture

`React + Vite` calls `GraphQL Yoga`, whose thin resolvers delegate to TypeScript services. Services enforce authorization, lifecycle and SLA rules and persist with Prisma 7.10.0 to PostgreSQL.

## Prerequisites and setup

- Bun 1.4+
- Docker Desktop / Docker Compose

```bash
docker compose up -d postgres
cd backend
cp .env.example .env
# Set a long, random JWT_SECRET in backend/.env (never commit it)
bun install
bun run prisma:migrate
bun run dev
```

PostgreSQL is exposed at host port `5434` (container port `5432`). The GraphQL endpoint is `http://localhost:4000/graphql`.

In a second terminal:

```bash
cd frontend
bun install
bun run dev
```

The Vite client defaults to the local GraphQL endpoint. Set `VITE_GRAPHQL_URL` to use another API URL.

## Tests and verification

```bash
cd backend
bun run typecheck
bun test

cd ../frontend
bun run build
```

The ticket integration test uses the real local PostgreSQL database and creates uniquely named test rows, which it removes after each run.

## Design decisions

- JWTs contain only user ID and role, expire after one hour, and are read from `Authorization: Bearer <token>`.
- `USER` accounts can only access their own tickets. `AGENT` accounts can access unassigned tickets or tickets assigned to them; only agents may assign tickets or change their status.
- Valid lifecycle transitions are `OPEN → IN_PROGRESS/CLOSED`, `IN_PROGRESS → RESOLVED/CLOSED`, and `RESOLVED → IN_PROGRESS/CLOSED`.
- First agent comment writes `firstResponseAt` once. User comments never count as a response.
- SLA policies are database records, lazily initialized with documented defaults: urgent 1h/8h, high 2h/16h, medium 4h/24h, low 8h/40h (first response/resolution business minutes).
- Business time is deliberately UTC, Monday–Friday, 09:00–17:00. SLA state is derived: breached at/past deadline, at risk within one hour, otherwise on track.
- Ticket listing uses a bounded cursor connection (`first` 1–50) with database filtering and deterministic ordering.

## Example operations

```graphql
mutation Register { register(input: { name: "Ada", email: "ada@example.com", password: "StrongPassword123!" }) { id email } }
mutation Login { login(input: { email: "ada@example.com", password: "StrongPassword123!" }) { token user { role } } }
mutation CreateTicket { createTicket(input: { title: "Cannot sign in", description: "Login rejects valid credentials", priority: HIGH }) { id slaDeadline resolutionDeadline } }
query MyTickets { tickets(first: 20) { nodes { id title status firstResponseSlaState resolutionSlaState } pageInfo { hasNextPage endCursor } } }
```

## Troubleshooting

- If Prisma cannot connect, confirm Docker is running and port 5434 is available.
- Use `docker compose down -v` followed by `docker compose up -d postgres` only when you intentionally want to remove all local database data, then run migrations again.
- Run `bun run prisma:generate` after changing the Prisma schema; do not use `prisma db push` in place of migrations.
