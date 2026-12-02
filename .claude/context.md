# tis3a (تسعة): read before coding

pnpm + Turborepo monorepo: `apps/api` (NestJS), `apps/web` (TanStack Start), `apps/mobile` (Expo), `packages/contracts`.
Start at `AGENTS.md`, then the `AGENTS.md` of the app you touch. Rules live in `guides/` (index `guides/README.md`); hooks, checkers, git hooks and CI enforce them.

- Stay inside the issue scope; anything unclear: stop and ask the owner.
- Create modules/features with the generators only (`new:module`, `new:feature`).
- The stack is fixed: nothing new in a package.json without asking.
- Brand: `docs/brand` (تسعة mark, Alexandria + Geist Mono, ink/paper/lapis). Arabic, RTL.
- Never edit protected files or disable a check to get green. Before finishing: `pnpm check`, report honestly.
- Auth is not built yet: do not start it without the owner.
- Never commit or push unless asked; no Co-Authored-By or "generated with" lines.
