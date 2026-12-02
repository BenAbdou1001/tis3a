# apps/web (`@tis3a/web`)

TanStack Start + Router + Query + Table, Zustand, one axios client, Zod, shadcn/ui on Tailwind v4. Port 3000. Arabic, RTL; brand tokens from `docs/brand`.

## Shape

`src/routes` (thin: loader + component) · `src/features/<feature>` (self-contained, created by the generator, public barrel) ·
`src/shared` (cross-feature kit, never imports features) · `src/integrations/tanstack-query` · `tests` (mirrors `src`, MSW).

## Must follow

- [architecture](../../guides/frontend/architecture.md) · [feature-modules](../../guides/frontend/feature-modules.md) · [routing](../../guides/frontend/routing.md)
- [data-layer](../../guides/frontend/data-layer.md) · [state-management](../../guides/frontend/state-management.md) · [tanstack-skills](../../guides/frontend/tanstack-skills.md)
- [ui-brand](../../guides/frontend/ui-brand.md) · [security-a11y-performance](../../guides/frontend/security-a11y-performance.md)
- [naming-and-style](../../guides/frontend/naming-and-style.md) · [testing](../../guides/frontend/testing.md)

## Commands

`pnpm --filter @tis3a/web dev` · `pnpm --filter @tis3a/web new:feature <name>` · `pnpm --filter @tis3a/web check:arch` ·
`pnpm --filter @tis3a/web test` · `pnpm --filter @tis3a/web generate-routes`
