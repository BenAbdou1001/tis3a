---
name: nest-module
description: The tis3a NestJS module shape: generator, three Nest modules, layer jobs, router scopes, exceptions and status codes, repository and integration-test shapes. Use when adding or changing an API module.
---

# NestJS module (short form)

Full rules: [architecture](../../../guides/backend/architecture.md), [how-to-add-a-module](../../../guides/backend/how-to-add-a-module.md), [nest-wiring](../../../guides/backend/nest-wiring.md),
[module-map](../../../guides/backend/module-map.md).

1. Generate: `pnpm --filter @tis3a/api new:module <name> [--scope public] [--no-table]` (in module-map order, so status-code blocks match).
2. Three modules: `<m>.repository.module.ts` (imports nothing) → `<m>.domain.module.ts` (+ other modules' **domain modules**) →
   `<m>.http.module.ts`. Controllers only in `src/router/http/router.http.<scope>.module.ts`.
3. Layers: controller (route + Zod decorators + `@AppUser()`) → HTTP service (map, never throw) → domain (rules, transactions, throws
   typed exceptions) → repository (own tables, `userId` first, never throws).
4. Exceptions: one class per file, `module = '<m>'`, enum member status code, reverse-lookup key; HTTP status per
   [exceptions-status-codes](../../../guides/backend/exceptions-status-codes.md).
5. DTOs: `XSchema` + `XDto`, `@public` JSDoc, shape = the contract ([dto-validation](../../../guides/backend/dto-validation.md)).
6. Tests: unit spec per domain/service/util; integration spec per repository; an isolation test per endpoint.
7. `pnpm --filter @tis3a/api check:arch` must pass before anything else.

```ts
@Controller({ version: '1', path: '/habits' })
export class HabitsUserController {
  constructor(private readonly habitsHttpService: HabitsHttpService) {}

  @Post('/check/:id')
  @ApiSuccessResponse('Check a habit off for today', HabitsSchema, 200)
  async check(@AppUser() user: IAppRequestUser, @Param({ schema: HabitsIdRequestSchema }) p: HabitsIdRequestDto) {
    return this.habitsHttpService.check(user.id, p.id)
  }
}
```

Community depth: `nestjs-best-practices`, `api-and-interface-design` (project rules win: Zod, `jose`, repositories).
