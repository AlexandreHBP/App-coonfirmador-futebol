# Backend: stack
Node 24, npm 11, NestJS 12 (ESM, imports internos com sufixo `.js`), TypeScript 6, **Vitest** (o gerador atual do Nest usa Vitest, não Jest) + Supertest, class-validator/class-transformer, @nestjs/swagger. Sem banco por enquanto (padrão futuro: PostgreSQL + TypeORM).
Comandos (em `backend/`): `npm run start:dev`, `build`, `test`, `test:e2e`, `lint`.
Testes unitários: `*.spec.ts`; e2e: `test/*.e2e-spec.ts`.
