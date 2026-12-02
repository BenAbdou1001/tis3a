# Nest wiring

Every feature module is **three Nest modules** created by the generator:

```ts
// plans.repository.module.ts — repositories only, imports nothing (checked)
@Module({ controllers: [], providers: [PlansRepository], exports: [PlansRepository], imports: [] })
export class PlansRepositoryModule {}

// plans.domain.module.ts — domain + utils; imports its repository module and other modules' DOMAIN modules
@Module({
  controllers: [],
  providers: [PlansDomain, PlansUtil],
  exports: [PlansDomain, PlansUtil],
  imports: [PlansRepositoryModule, AreasDomainModule, TasksDomainModule, DaysDomainModule],
})
export class PlansDomainModule {}

// plans.http.module.ts — HTTP service; imports its domain module
@Module({ controllers: [], providers: [PlansHttpService], exports: [PlansHttpService], imports: [PlansDomainModule] })
export class PlansHttpModule {}
```

## Rules

- Feature modules keep `controllers: []` (**checked**). Controllers are registered only in the router scope modules, together with their
  http module (**checked**):
  - `src/router/http/router.http.public.module.ts`: routes without a user (`@AppPublic({ reason })` on every route, **checked**);
  - `src/router/http/router.http.user.module.ts`: signed-in routes.
- A repository module is imported only by its own domain module (**checked**). Another module needs data → import its **domain module**.
- Kits in `src/common` are exported by the global `src/common/common.module.ts`: inject them anywhere without importing.
- Global providers (throttler guard, `AppAuthGuard`, `AppPermissionGuard`, filters) are wired once in `src/app/app.module.ts`.
- Worker jobs register in a domain's `onApplicationBootstrap` through `WorkerService.registerIntervalJob(name, seconds, handler)` and
  are skipped when `WORKERS_ENABLED=false`.
- Empty `providers: []` means the module should not exist (**checked**).

Related: [architecture](architecture.md), [how-to-add-a-module](how-to-add-a-module.md).
