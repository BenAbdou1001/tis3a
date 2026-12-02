# apps/api (`@tis3a/api`)

NestJS + Drizzle ORM + PostgreSQL + Zod. Port 4000. Entry point for the backend layer; the rules are in `guides/backend`.

## Shape

`src/app` (framework: guards, filters, exceptions) · `src/configs` · `src/common` (tier 1 kit, never imports modules) ·
`src/router` (controllers registered per scope) · `src/modules/<module>` (tier 3, identical shape, created by the generator) ·
`test` (unit, mirrors `src`) · `test-int` (repositories against a real `*_test` database).

## Must follow

- [architecture](../../guides/backend/architecture.md) · [module-map](../../guides/backend/module-map.md) · [how-to-add-a-module](../../guides/backend/how-to-add-a-module.md) · [nest-wiring](../../guides/backend/nest-wiring.md)
- [repository-pattern](../../guides/backend/repository-pattern.md) · [database-drizzle](../../guides/backend/database-drizzle.md) · [data-model](../../guides/backend/data-model.md)
- [dto-validation](../../guides/backend/dto-validation.md) · [exceptions-status-codes](../../guides/backend/exceptions-status-codes.md) · [http-routing](../../guides/backend/http-routing.md) · [api-endpoints](../../guides/backend/api-endpoints.md)
- [auth](../../guides/backend/auth.md) · [security](../../guides/backend/security.md) · [config-env](../../guides/backend/config-env.md)
- [naming](../../guides/backend/naming.md) · [code-style](../../guides/backend/code-style.md) · [testing](../../guides/backend/testing.md)

## Commands

`pnpm --filter @tis3a/api dev` · `pnpm --filter @tis3a/api new:module <name> [--scope user|public]` · `pnpm --filter @tis3a/api check:arch` ·
`pnpm --filter @tis3a/api test` · `pnpm --filter @tis3a/api test:int` · `pnpm --filter @tis3a/api db:generate` · `pnpm --filter @tis3a/api db:migrate`
