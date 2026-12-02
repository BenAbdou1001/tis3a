# How to add a module

1. Check [module-map](module-map.md): the module, its tables and its dependencies must be listed there (or in the issue).
2. Generate it: `pnpm --filter @tis3a/api new:module <name>` for signed-in routes, add `--scope public` for routes
   without a user, `--no-table` for a module that composes others. A shared infrastructure kit:
   `pnpm --filter @tis3a/api new:module <name> --kit`.
3. The generator creates the three modules (repository, domain, http), every folder, a status-code block, an example
   exception, DTOs, unit specs, an integration spec, registers the controller in `src/router/http/router.http.<scope>.module.ts`
   and the status codes in `src/configs/swagger.config.ts`.
4. Replace the placeholders: the table ([database-drizzle](database-drizzle.md)), the repository interface, the domain
   rules, the DTOs ([dto-validation](dto-validation.md)), the routes ([api-endpoints](api-endpoints.md)).
5. `pnpm --filter @tis3a/api db:generate` for the migration; commit it.
6. `pnpm --filter @tis3a/api check:arch`, `pnpm --filter @tis3a/api test`, `pnpm --filter @tis3a/api test:int`.
7. Add the module's wire types to `packages/contracts` ([contracts](../contracts.md)).
