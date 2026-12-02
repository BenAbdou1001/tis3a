# UI/UX reference: the Miqat prototype (read-only)

The clickable prototype tis3a was designed from. It is the **UI/UX directive**: layout, information hierarchy, states, interactions and
copy structure of every screen. It is **not** the visual identity: colours, typography, logo and graphics come from the tis3a brand
kit (`docs/brand`). Rules: guides/frontend/ui-brand.md (section 1, "UI directive").

| Read | For |
| --- | --- |
| `specs/2026-11-28-miqat-ux-redesign.md` | the product/UX decisions (two places + Insights, first run, one Start button, wrap-up, habits, settings) |
| `specs/2026-11-29-fixed-habits-schedule-choice-design.md` | fixed-time habits, "Arrange it for me" / "Just my hours", the spacing scale |
| `specs/2026-11-29-today-redesign-design.md` | Today: header, focus panel states, time-blocked agenda, side column, evening review |
| `specs/2026-11-29-week-redesign-design.md` | Week: summary, time log, weekly plan, side column, wrap-up entry |
| `audits/2026-11-30-today-week-ux-audit.md` | fixes agreed after the redesign (hierarchy, legends, the prayer-gap state) |
| `src/app/*.tsx` | the screens as built (today, week, wrapup, insights, settings, habits, first-run, App shell, features dialogs) |
| `src/app/model.ts`, `src/app/insights-model.ts` | the pure rules the screens use (see guides/general/domain-rules.md) |
| `check-flows.mjs` | the states and transitions the prototype verified |

Copied from `Miqat Prototype/` at commit `7b391ea` (2026-11-30). Prototype-only details are not directives: the simulated clock and
seed data, mock sign-in, English copy, the Poppins/DM Mono fonts and the orange/brown palette.
