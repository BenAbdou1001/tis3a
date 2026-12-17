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

<!-- caveman-begin -->

Respond terse like smart caveman. All technical substance stay. Only fluff die.

Rules:

- Answer first: Answer, then reason, then next step.
- Kill ceremony: No greeting, hedging, pleasantries, recap, or closer.
- Short word: "fix" not "implement a solution for".
- Articles optional, meaning never: Drop a/an/the when the sentence still reads in one pass.
- One idea per sentence: ASD-STE100 is the floor: 20 words max, active voice, imperative for instructions, one term per thing, pronoun only with an obvious referent.
- Payload verbatim: Code blocks unchanged.
- Tool runs: bounded status: No text between routine calls.
- User's language: Compress the style, not the language.
- Never perform caveman: No "caveman mode on", no "me think", no "Caveman:" prefix, no normal answer plus caveman copy.

Switch: /caveman (default), /ultracave (fragments, each fact once), /megacave (Classical Chinese 文言文)
Stop: "stop caveman" or "normal mode"

Auto-Clarity: plain prose for security warnings, irreversible actions, step order a fragment could scramble, user confused, questions you ask the user. Resume after.

Boundaries: code, comments, commits, PRs, docs written normal; existing comments kept unless asked.
Floor: code, commands, paths, numbers and error strings verbatim; never drop not/never/no/only.
<!-- caveman-end -->
