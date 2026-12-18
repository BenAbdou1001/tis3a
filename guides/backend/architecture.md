# Backend architecture

`apps/api` (`@tis3a/api`) is one NestJS application serving the web app and the mobile app over REST (`/v1`). Stack: **NestJS 12**,
**Drizzle ORM** on **PostgreSQL 17** (`pg`), **Zod**, **jose**, `@nestjs/throttler`, `@nestjs/swagger` (development only), **Vitest**.
Background jobs run in-process through the worker kit on Postgres tables (decision D-05). Rules marked **checked** fail
`pnpm --filter @tis3a/api check:arch`.

## 1. Tiers

| Tier             | Folder                                                                                                                                                | May import                              | Never imports                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| framework        | `src/app` (guards, filters, interceptors, exceptions, decorators, env schema)                                                                         | `src/common`, `src/configs`             | feature modules                                                                                      |
| configs          | `src/configs` (one `registerAs` per concern)                                                                                                          | the env schema                          | anything else                                                                                        |
| kit (tier 1)     | `src/common/<kit>` (database, request, response, pagination, secret, worker, email; token, clock, prayer, geocoding, push, render as issues add them) | `src/app`, `src/configs`, other kits    | `src/modules` (**checked**)                                                                          |
| router           | `src/router` (one module per access scope)                                                                                                            | modules' http modules and controllers   | —                                                                                                    |
| feature (tier 3) | `src/modules/<module>`                                                                                                                                | kits, other modules' **domain modules** | other modules' repositories, services, controllers, tables (**checked**; tables may FK other tables) |

## 2. Request flow

`Controller → HTTP service → Domain → Repository → DatabaseService (Drizzle)`. One worked example, the mid-week rebalance (A3.2):

```ts
// controllers/plans.user.controller.ts — route + decorators only (checked: no logic, no try/catch)
@Post('/rebalance/:weekStart')
@ApiSuccessResponse('Rebalance the current week from today', PlansSchema, 200)
async rebalance(
    @AppUser() user: IAppRequestUser,
    @Param({ schema: PlansWeekParamRequestSchema }) params: PlansWeekParamRequestDto,
    @Body({ schema: PlansRebalanceRequestSchema }) body: PlansRebalanceRequestDto,
): Promise<IResponseReturn<PlansDto>> {
    return this.plansHttpService.rebalance(user.id, params.weekStart, body);
}

// services/plans.http.service.ts — request DTO → domain → response DTO (checked: throws nothing, no DB)
async rebalance(userId: string, weekStart: string, body: PlansRebalanceRequestDto): Promise<IResponseReturn<PlansDto>> {
    const plan = await this.plansDomain.rebalance(userId, weekStart, toPointsMap(body.points));
    return { data: this.plansUtil.mapDto(plan) };
}

// domains/plans.domain.ts — every rule, the only place that throws and opens transactions
async rebalance(userId: string, weekStart: string, after: IPlansPoints): Promise<IPlansWithPoints> {
    const plan = await this.getOneByWeek(userId, weekStart);              // PlansNotFoundException
    const today = this.clockService.localDate(await this.usersDomain.timezoneOf(userId));
    if (!this.plansUtil.isCurrentWeek(plan, today)) throw new PlansWeekOverException();
    if (this.plansUtil.sum(after) !== PlansFocusPoints) throw new PlansPointsNotNineException();
    if (this.plansUtil.samePoints(plan.points, after)) throw new PlansRebalanceUnchangedException();
    return this.databaseService.withTransaction(async tx => {
        await this.plansRepository.insertRebalance(userId, { planId: plan.id, effectiveDate: today, before: plan.points, after }, tx);
        await this.plansRepository.replacePoints(userId, plan.id, after, tx);
        return this.getOneByWeek(userId, weekStart, tx);
    });
}

// repositories/plans.repository.ts — its own tables only, filtered by userId, throws nothing
async replacePoints(userId: string, planId: string, points: IPlansPoints, tx?: IDatabaseTransactionClient): Promise<void> {
    const db = tx ?? this.databaseService.client;
    await db.delete(planPointsTable).where(and(eq(planPointsTable.planId, planId), eq(planPointsTable.userId, userId)));
    await db.insert(planPointsTable).values(Object.entries(points).map(([areaId, p]) => ({ planId, areaId, userId, points: p })));
}
```

| Layer        | Does                                                                      | Never                                                  |
| ------------ | ------------------------------------------------------------------------- | ------------------------------------------------------ |
| Controller   | route, validation decorators, `@AppUser()`, Swagger docs                  | logic, `try/catch`, repositories/domains (**checked**) |
| HTTP service | map request DTO → domain call → response DTO                              | `throw`, database, repositories (**checked**)          |
| Domain       | rules, invariants, transactions, cross-module calls through other domains | queries (`.client`), response DTOs (**checked**)       |
| Repository   | Drizzle queries on its own tables, always filtered by `userId`            | `throw`, other repositories, domains (**checked**)     |
| Util         | pure functions (allocation, streaks, mapping)                             | IO, `throw` (returns results) (**checked**)            |

## 3. Dependencies between modules

One way only, as listed in [module-map](module-map.md). A cycle means the boundary is wrong; `forwardRef` is never the fix (**checked**).
Composing modules (`days`, `today`, `weeks`, `insights`, `account`) own no table and no repository.

## 4. Fixed stack (checked)

Not allowed: other ORMs (Prisma, TypeORM, Mongoose, Sequelize, MikroORM, Knex), Redis clients and BullMQ (D-05), class-validator,
class-transformer, Joi, Yup, Valibot, drizzle-zod (Zod by hand), Passport and its strategies, `@nestjs/jwt`, `jsonwebtoken` (`jose`),
bcrypt/bcryptjs/argon2 (`node:crypto` scrypt), axios/got/node-fetch (global `fetch`), google-auth-library, cookie-parser, express-session,
lodash, moment.

Related: [module-map](module-map.md), [nest-wiring](nest-wiring.md), [repository-pattern](repository-pattern.md),
[dto-validation](dto-validation.md), [exceptions-status-codes](exceptions-status-codes.md).
Community depth: skills `nestjs-best-practices`, `api-and-interface-design` (the project's rules win where they differ: Zod, not
class-validator; `jose`, not Passport; repositories, not services querying).
