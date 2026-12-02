# HTTP routing

- URI versioning: every route is under `/v1` (`@Controller({ version: '1', path: '/<module>' })`).
- Two access scopes, each a router module: **public** (`router.http.public.module.ts`, every route `@AppPublic({ reason })`,
  stricter throttler) and **user** (`router.http.user.module.ts`, signed-in). A route's scope decides the controller file:
  `<m>.public.controller.ts` or `<m>.user.controller.ts`.
- Path style: `/<module>/<verb>[/:id]` (`list`, `get`, `create`, `update`, `delete`, plus domain verbs such as
  `rebalance`, `check`, `complete`). The full list is in [api-endpoints](api-endpoints.md).
- Controllers take validated DTOs and the signed-in user (`@AppUser()`), call one HTTP-service method and return its
  result. Status codes: 200 reads and actions, 201 creates, 204 empty responses.
- Rate limits (NFR-10): auth routes 30/min per IP; everything else 200/min per user; timer start 30/min per user.
