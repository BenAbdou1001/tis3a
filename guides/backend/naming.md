# Naming

| Thing                             | Rule                                                                        | Example                                                 |
| --------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------- |
| Module folder                     | kebab-case, plural for entities                                             | `areas`, `habits`                                       |
| File                              | `<module>.<qualifier?>.<role>.ts`, role from the closed list in the checker | `plans.rebalance.request.dto.ts`                        |
| Class                             | PascalCase + role                                                           | `PlansDomain`, `PlansRepository`, `PlansUserController` |
| Interface / type in `interfaces/` | `I` prefix                                                                  | `IPlans`, `IPlansRepository`                            |
| Enum                              | `Enum` prefix, camelCase keys                                               | `EnumPlansStatusCodeError.pointsNotNine`                |
| Constant                          | PascalCase                                                                  | `PlansFocusPoints = 9`                                  |
| Table export                      | camelCase + `Table`                                                         | `planPointsTable`                                       |
| DB table / column                 | snake_case, plural tables                                                   | `plan_points.area_id`                                   |
| Route                             | `/v1/<module>/<verb>`                                                       | `/v1/plans/rebalance/2026-12-07`                        |
| Wire fields                       | camelCase                                                                   | `weekStart`, `targetMinutes`                            |
