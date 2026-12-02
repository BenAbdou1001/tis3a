# Definition of done

An issue is done when all of these hold:

1. Every acceptance criterion of the issue is met and covered by a test.
2. Nothing outside the issue's Scope changed.
3. `pnpm check` passes locally and in CI.
4. Modules and features were created with their generators; the architecture checkers pass.
5. Wire types are in `packages/contracts`, and every consumer (api DTOs, web/mobile mappers, MSW handlers) is updated.
6. Copy is in the app's Arabic string catalogue, follows the tone rules in [principles](principles.md), and fits RTL.
7. UI: keyboard and screen-reader usable, touch targets ≥ 44 px, works from 320 px wide, light and dark.
8. New endpoints appear in OpenAPI (`/openapi.json` in development) with their error codes.
9. The PR describes how it was tested; the reviewer guardians have no open findings.
