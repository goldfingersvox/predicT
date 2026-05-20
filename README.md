# Tashboard

Monorepo with a React client and a Fastify server.

## Structure

```
Tashboard/
  client/   # React + Vite + TanStack Router/Query
  server/   # Fastify + Postgres + Redis
```

## Getting started

Start Postgres and Redis:

```bash
docker compose up -d
```

Run the server:

```bash
cd server
cp .env.example .env
npm install
psql "$DATABASE_URL" -f src/db/schema.sql
npm run dev
```

Run the client:

```bash
cd client
npm install
npm run dev
```

## Tests

```bash
cd server && npm test
```
