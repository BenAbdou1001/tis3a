# Copilot instructions

Follow [AGENTS.md](../AGENTS.md) (root, then the `AGENTS.md` of the app you touch) and [guides/](../guides/README.md).

Non-negotiables:

1. Stay inside the issue's Scope; nothing from Out of scope.
2. Create API modules and web/mobile features with the generators only.
3. The stack is fixed: no second HTTP client, state library, UI kit, ORM or validator; no `forwardRef`; nothing new in a `package.json` without the owner.
4. Wire types live in `packages/contracts`.
5. Never read or write `.env` files; nothing secret in `EXPO_PUBLIC_*`.
6. Never edit protected or generated files; never disable a rule or check to get green.
7. `pnpm check` passes before done; report honestly.
8. Conventional Commits, PR to `develop` with `Refs #<n>`, no Co-Authored-By or "generated with" lines.
9. UI: shadcn/ui primitives (web), NativeWind (mobile), tis3a tokens only (brand: `docs/brand`); Arabic, RTL.
