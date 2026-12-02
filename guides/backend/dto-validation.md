# DTO validation

Every input is validated by **Zod** at the edge; every output is a DTO that matches `@tis3a/contracts`.

```ts
// dtos/request/plans.create.request.dto.ts
/**
 * Validates the body of POST /v1/plans/create.
 * @public
 */
export const PlansCreateRequestSchema = z
  .object({
    weekStart: z.iso.date(),
    goalText: z.string().trim().min(10).max(200),
    goalTaskIds: z.array(z.uuid()).max(20),
    newGoalTasks: z.array(z.string().trim().min(1).max(200)).max(20),
    points: z.array(z.object({ areaId: z.uuid(), points: z.number().int().min(0).max(9) })),
    newAreas: z
      .array(z.object({ name: z.string().trim().min(1).max(40), points: z.number().int().min(0).max(9) }))
      .max(8),
    scheduleMode: z.enum(['arrange', 'own']),
  })
  .refine((b) => [...b.points, ...b.newAreas].reduce((s, p) => s + p.points, 0) === 9, {
    message: 'Points must total exactly 9',
    path: ['points'],
  })

/**
 * Body of POST /v1/plans/create.
 * @public
 */
export type PlansCreateRequestDto = z.infer<typeof PlansCreateRequestSchema>
```

## Rules

- Inputs go through `@Body/@Query/@Param({ schema })` from `src/common/request/decorators/request.decorator.ts`; never Nest's own
  decorators (**checked**). Failure → 422 `request.validation` with every issue (`path`, `message`).
- File naming: `dtos/request/<m>.<action>.request.dto.ts`, `dtos/<m>.dto.ts`, `dtos/response/<m>.<name>.response.dto.ts` (**checked**);
  each `XSchema` exports a matching `XDto` type (**checked**) and carries a JSDoc ending in `@public` (**checked**).
- Express product rules that need no data in the schema (lengths, enums, integer ranges, the 9-point sum, `YYYY-MM-DD`). Rules that
  need data (ownership, overlaps, "already exists") belong to the domain.
- Normalise at the edge: `trim()`, `toLowerCase()` for emails, coordinates rounded to 5 dp, optional-empty strings to `undefined`.
- Response DTOs are built by a util (`mapDto`) from rows; no Drizzle row ever leaves the API. Field names and types equal the contract.
- OpenAPI (`/openapi.json`, development) is generated from the same schemas via `ApiSuccessResponse`.

Related: [api-endpoints](api-endpoints.md), [contracts](../contracts.md). Community depth: skill `zod`.
