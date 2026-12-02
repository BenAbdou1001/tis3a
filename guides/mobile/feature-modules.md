# Mobile feature modules

Create a feature with `pnpm --filter @tis3a/mobile new:feature <name>`; never by hand. Shape and rules are the web ones
([frontend feature-modules](../frontend/feature-modules.md)) with these differences:

```
src/features/<feature>/
├── api/ keys.ts · service.ts · mappers.ts · queries.ts · mutations.ts     (same as web; mappers tested, checked)
├── components/ + index.ts                                                 native components (react-native.md)
├── hooks/                                                                 use-*.ts (app lifecycle, notifications…)
├── stores/ · lib/ · types/index.ts
└── index.ts                                                               PUBLIC BARREL
```

- Screens in `app/` import only the barrel and render one page component (**checked**: no `useQuery`/`apiClient` in `app/`).
- Feature names and issue numbers match the web (`M` instead of `W`): `auth`, `onboarding`, `settings`, `reminders`, `areas`, `tasks`,
  `plans`, `today`, `sessions`, `week`, `wrapup`, `habits`, `close`, `insights`.
- Where web and mobile need the same pure helper (time parsing, duration formatting), each app keeps its own copy with the same tests;
  shared code across apps goes to `packages/contracts` only when it is a constant or a type.

Related: [architecture](architecture.md), [data-layer](data-layer.md), [navigation](navigation.md).
