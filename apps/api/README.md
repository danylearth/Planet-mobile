# @planet-earth/api

**Placeholder only.** This folder exists to mirror the production monorepo architecture.

The real backend will be implemented here later with:

- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL via Prisma ORM
- **Cache/Realtime**: Redis
- **AI**: Anthropic Claude API (DOT layer)
- **Auth**: JWT + refresh tokens

Until then, all API behaviour is mocked in `packages/shared/api` and consumed by the mobile and web apps via TanStack React Query.
