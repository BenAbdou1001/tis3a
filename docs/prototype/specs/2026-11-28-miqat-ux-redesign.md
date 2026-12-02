# Miqat UX redesign — spec

**Status:** agreed 2026-11-28 · **Applies to:** `Miqat Prototype/` (Vite + React 18 prototype)
**Background:** product audit and before/after page — https://claude.ai/artifact/RhyvnvHdXPSvCKGrsHV3iM

## Product decisions

**Kept (owner's call):**
1. **Focus points** stay the user's stated priorities: 9 points, zero-sum, must total exactly 9. They feed the schedule engine and are compared with actual hours for stats.
2. **Schedule engine** stays: points → allocated blocks. The Now card shows what the schedule assigns to the current block.
3. **Rebalance** stays as the user's explicit control over the plan.

**Changed:**
4. **Hours shown next to points everywhere:** `hours = round(points / 9 × 19 × 2) / 2` (19h weekly target).
5. **Every rebalance is kept as history**: time, points before, points after. It is shown on Week and used in the wrap-up.
6. **Two places**: Today and Week. Settings sits under the profile. Setup, Review, Sessions, Routine, Onboarding and Sign in stop being navigation items.
7. **First run** (3 screens, then Today): Continue with Google (mock), then location with today's prayer times, then a first plan (goal, goal tasks, areas with points). There is no categories, sub-categories, tasks or block-types step. Habits are added later from Today.
8. **Areas are created in the points step** (add a row, give it points). User-facing words: *area* (dynamic category), *habit* (routine category), *focus time*, *rest*.
9. **The goal is measured**: free text, plus 1–5 **goal tasks** (the definition of done), plus an end-of-week **verdict**: Achieved / Partly / Not achieved. Progress = goal tasks done ÷ goal tasks. When the verdict and the progress disagree, show an insight.
10. **One Start button** with optional duration chips (Open · 30m · 1h · 1h 30m · 2h). A chip makes the timer count down; after zero it shows time over. **Change** picks another area or task for this session only; the plan is untouched.
11. **Stopping asks** `Finished "<task>"?` (Yes, done / Not yet).
12. **Sessions record actual minutes.** No 30-minute rounding, no "save as 30?" dialog. Under 5 minutes is not saved, with an **Undo** toast.
13. **Log past work from the day rail:** tap a past block, get a dialog pre-filled with the block's time and its scheduled area. The same dialog sets the block to Focus / Habit / Rest, applying from next week.
14. **Week page**: the goal with progress, areas (points · hours done of planned · tasks), Rebalance plus change history, the **24×7 time grid** log, and habit dots.
15. **24×7 time grid**: columns are days, rows are hours. Sessions are drawn at their real start and length. Each day's prayer times are drawn as markers. The axis starts one hour before the earliest Fajr (floored to the hour) and ends at 24:00. Anything earlier goes into a compressed "Night" band.
16. **Week wrap-up** (replaces Review + Setup): **Recap** (hours vs plan, priority gap, goal progress, verdict), **Carry over** (unfinished tasks pre-ticked), **Next week** (goal, goal tasks, points with hours, schedule preview), then **Start week N**. Opened from Week, and from a Today card on the last day of the week.
17. **Habits** are checked off in one place (the strip on Today) and shown as dots on Week. Tapping one opens a sheet with streak, this week's dots, yearly history and the rest-day line. The Routine page goes away.
18. **Tasks**: the user sets only *This week*, *Part of the goal* and *Done*. *In progress* (has a session) and *Parked* (area has 0 points) are worked out by the app.
19. **Close the day** is one card on Today and can check off missed habits. The sidebar entry goes away.
20. **Settings**: Account (Google), Location & prayer times, Week starts on, Your data. Nothing else.
21. **Priority gap**: per area, planned share (points ÷ 9) vs actual share of hours. Shown in the Recap.

## Fixed numbers & simulation
- Now: Tuesday 1 July 2025, 14:20, Algiers (unchanged). Weekly target 19h.
- Prayer times are simulated: today = 04:45 / 12:52 / 16:30 / 20:11 / 22:18. Daily drift for other days: Fajr +1 min/day, Dhuhr 0, Asr 0, Maghrib −1, Isha −1.
- Seed: Mon 6h (5 sessions), Tue 5h (4 sessions); Bakeit 7.5h, Work 1.5h, Content 2h.

## Out of scope
Real OAuth, real prayer-time API, multi-week history, sub-category points, backend changes, landscape and large-text testing.

## Acceptance
- `npm test` (pure logic), `check:contrast`, `check:a11y`, `check:data` and `check:flows` all pass.
- `vite build` succeeds.
- No page or element shows a figure that isn't derived from state or seed data.
