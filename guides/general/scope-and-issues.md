# Scope and issues

## Where scope lives

- The product scope is the tis3a PRD; deviations are in [product-decisions](product-decisions.md).
- Work is cut into issues in `issues/` (index and timeline: `issues/README.md`), mirrored to GitHub Issues + Projects.
- An issue does **one job**. Anything not in its Scope is out of scope, even when it looks related.

## Issue IDs

| Prefix | App                                                           | Example |
| ------ | ------------------------------------------------------------- | ------- |
| `A`    | `apps/api`                                                    | `A2.3`  |
| `W`    | `apps/web`                                                    | `W2.6`  |
| `M`    | `apps/mobile`                                                 | `M2.6`  |
| `C`    | `packages/contracts` or cross-app (CI, deploy, observability) | `C0.1`  |

`<prefix><phase>.<n>`: the phase is the release slice (0 platform, 1 foundation, 2 plan and act, 3 review, 4 habits,
5 close and insights, 6 hardening).

## Issue template (all sections required)

Every issue (in `issues/` and on GitHub) follows this structure, rendered from `issues/.plan` by `issues/.plan/render_issues.py`:

| Section              | Holds                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Title                | `[Type] <ID> — <short title>`; types: Feature, Chore, Infra, Security, Performance, Accessibility, Test, Content |
| Context              | what exists today, what triggered the work, why it matters                                                       |
| Problem Statement    | **Current behavior** and **Expected behavior**                                                                   |
| Objective            | the outcome, not the implementation                                                                              |
| Scope                | **In Scope** checklist and **Out of Scope** (with the issue that does it)                                        |
| Requirements         | **Functional** (`FR-01`…: the detailed behaviour) and **Technical** (`TR-01`…: conventions and constraints)      |
| Acceptance Criteria  | `Given … when … then …` checks, each one becomes a test                                                          |
| Implementation Notes | prototype screen to match, modules, edge cases                                                                   |
| Testing Strategy     | unit, integration, manual and regression checks                                                                  |
| Dependencies         | **Depends on** (other tracks), **Blocked by** (same track), **Blocks**, **Related to** (web/mobile twin)         |
| References           | prototype design, guides, PRD stories and requirements, timeline                                                 |

Blockers are also set as native GitHub "blocked by" relationships. Never start an issue whose blockers are not merged.

## Rules

1. Read the issue and the guides of its app before planning (skill `implement-issue`).
2. Anything ambiguous, or a rule in the issue that conflicts with a guide: stop and ask the owner.
3. A change the issue did not ask for goes into a new issue, not into the current PR.
4. Contracts change in the same PR as the API endpoint that needs them ([contracts](../contracts.md)).
