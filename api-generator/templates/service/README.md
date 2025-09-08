# __service_name__

Lightweight Node.js + TypeScript + Express microservice.

## Quickstart

```bash
npm install
npm run dev
# endpoints
curl http://localhost:3000/healthz
curl http://localhost:3000/readyz
curl http://localhost:3000/metrics
curl "http://localhost:3000/api/v1/__endpoint__?limit=5"
```

## Configure

- Port: `config/default.json` or `PORT` env var
- Log level: `LOG_LEVEL` env var (default `info`)
 - Copy `env.example` to `.env` to set local env values
 - Env is validated at startup with Zod (see `src/utils/env.ts`). If invalid, service exits with a readable error

## Docker

```bash
docker build -t __service_name__:local .
docker run --rm -p 3000:3000 -e PORT=3000 __service_name__:local
```

Container includes HEALTHCHECK and runs as non-root.

## Observability

- Prometheus metrics at `/metrics` (default process metrics + request duration)
- OpenTelemetry tracing (enable with `OTEL_ENABLED=true` and optional `OTEL_EXPORTER_OTLP_ENDPOINT`)
  - Auto-instrumentations for common Node/HTTP libs

## Health and readiness

- Liveness: `/healthz`
- Readiness: `/readyz` (extend to reflect DB/queue readiness if used)

## API

- Versioned under `/api/v1`
- Zod request validation via `validate()` middleware

## Errors and correlation

- Central error handler returns consistent JSON error shape
- `x-request-id` is attached/propagated for log correlation

## Shutdown

- Graceful SIGINT/SIGTERM handling; closes server and tracing cleanly

## Add a database (Postgres example)

Pick an ORM (Prisma, TypeORM, Sequelize). Below are minimal setups.

### Option A: Prisma

1) Install
```bash
npm i -D prisma
npm i @prisma/client
npx prisma init --datasource-provider postgresql
```
2) Set env
```bash
# .env
DATABASE_URL="postgresql://user:pass@localhost:5432/db?schema=public"
```
3) Define schema
```prisma
// prisma/schema.prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  createdAt DateTime @default(now())
}
```
4) Migrate and generate
```bash
npx prisma migrate dev --name init
```
5) Use in code
```ts
// src/utils/db.ts
import { PrismaClient } from '@prisma/client';
export const prisma = new PrismaClient();
```
```ts
// src/services/__endpoint__/service.ts
import { prisma } from '../../utils/db';
export async function get__Endpoint__() {
  const users = await prisma.user.findMany({ take: 1 });
  return users;
}
```

### Option B: TypeORM

1) Install
```bash
npm i typeorm reflect-metadata pg
```
2) Config
```ts
// src/utils/data-source.ts
import 'reflect-metadata';
import { DataSource } from 'typeorm';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [__dirname + '/../**/*.entity.{ts,js}'],
  synchronize: true,
});
```
3) Entity
```ts
// src/entities/User.entity.ts
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) email!: string;
}
```
4) Use in code
```ts
// src/server.ts (before app.listen)
import { AppDataSource } from './utils/data-source';
await AppDataSource.initialize();
```
```ts
// src/services/__endpoint__/service.ts
import { AppDataSource } from '../../utils/data-source';
import { User } from '../../entities/User.entity';
export async function get__Endpoint__() {
  return AppDataSource.getRepository(User).find({ take: 1 });
}
```

### Option C: Sequelize

1) Install
```bash
npm i sequelize pg pg-hstore
npm i -D @types/sequelize
```
2) Init
```ts
// src/utils/sequelize.ts
import { Sequelize, DataTypes } from 'sequelize';
export const sequelize = new Sequelize(process.env.DATABASE_URL as string, { dialect: 'postgres' });
export const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  email: { type: DataTypes.STRING, unique: true },
});
```
3) Sync and use
```ts
// src/server.ts (before app.listen)
import { sequelize } from './utils/sequelize';
await sequelize.sync();
```
```ts
// src/services/__endpoint__/service.ts
import { User } from '../../utils/sequelize';
export async function get__Endpoint__() {
  return User.findAll({ limit: 1 });
}
```

## docker-compose (local Postgres)

```yaml
version: '3.8'
services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
      POSTGRES_DB: db
    ports:
      - '5432:5432'
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

Set `DATABASE_URL=postgresql://user:pass@localhost:5432/db` in `.env`.

## Other databases

- MySQL: replace driver and connection URL; Prisma/TypeORM/Sequelize all support it
- SQLite: great for dev; set proper file path and adapters
- MongoDB: use Prisma Mongo, Mongoose, or TypeORM Mongo

## Testing
Installed: Vitest, MSW, Supertest

Commands:
```bash
npm test
npm run test:watch
npm run test:coverage
```

Examples:
- `test/__endpoint__.test.ts`: Supertest API test
- `vitest.setup.ts` + `test/msw.handlers.ts`: MSW setup and example mock

## Production notes

- Turn off `synchronize` outside dev (TypeORM)
- Use migrations for schema changes
- Configure pool sizes and connection retries
