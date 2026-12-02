# Fixed-time habits, schedule choice, spacing pass — design

**Status:** agreed with the owner 2026-11-29 · **Applies to:** `Miqat Prototype/` · **Builds on:** `2026-11-28-miqat-ux-redesign.md`

## Why
- Habits should become automatic, not wished-for: same time, every day. Missing the time is allowed but visible.
- Some weeks the user wants the app to place work in blocks; other weeks they only want to know how many hours each area needs.
- The screens are one system already; spacing and sizes are what's inconsistent.

## Decisions (owner)
1. **Habits have a fixed daily time**: a prayer block (before/after a prayer) plus a length (30m · 1h · 1h 30m). The habit holds only that slice; the rest of the block stays focus time or rest.
2. **During its time** Today's main card shows the habit ("Quran · until 05:45") with a done button.
3. **If its time passes undone** it becomes flexible for the rest of the day: the Habits list says it missed its time and can be done any time today.
4. **A late check-off counts for the streak.** It is recorded as *late*, and there are warnings (below).
5. **Day config lives in Settings → "Your day"**, not in the week plan: habits (time + length, add/edit) and blocks (Focus / Rest). Settings grows from 4 sections to 5 (overrides spec decision 20).
6. **Two schedule choices** in the week plan (wrap-up and first run): **Arrange it for me** (the app places areas into focus blocks from the points; schedule preview shown) or **Just my hours** (no placement; hours per area only; Today asks what you're working on).
7. **UI pass = spacing and sizes only** (padding, gaps, heights, type sizes). No colour or style changes.

## My calls (correct any)
- **Habit slice placement:** in an *after* block the slice starts at the block start; in a *before* block it ends at the prayer (block end). Length can't exceed the block.
- **Blocks are Focus or Rest only.** "Habit" stops being a block type; the rail draws habit slices on top of blocks. Seed: Before Fajr, Before Asr, Before Maghrib, After Isha = Rest; others Focus. Habits: Quran after Fajr 30m · Sport before Asr 1h · Reading after Isha 30m.
- **Warnings for late habits:**
  - Habits list: a missed-time habit shows "Missed 05:15 · do it today" in the warning colour; checked late shows "Done late".
  - Habit sheet: "On time N of last M days" from on-time history; when 3 or more of the last 7 done days were late, a nudge: "Quran keeps slipping from 05:15. Keep the time, or move it in Settings."
  - Week habit dots: a late day is a ring in the habit colour, not a filled dot.
- **"Just my hours" on Today:** the Now card asks "What are you working on?" with area chips ordered by hours left; Start needs a pick. The rail shows focus blocks unassigned ("Focus time").
- **Block config change applies from today** (it's a standing setting now, not "next week"); the rail dialog keeps a shortcut to it, minus the habit option.
- **Spacing scale:** page gap 24, card padding 24 (20 under 640px), in-card section gap 16, row min-height 44, card title 16/500, page title 28/500, secondary buttons 36px, the one primary action per card 44px; all clock times in mono, durations and counts in Poppins. Every card same chrome (no border on only one).

## Out of scope
Real notifications, multi-week history beyond seeds, drag-to-schedule, per-day different habit times.

## Acceptance
All existing checks (updated where copy/structure moved) plus new flow checks for: Settings → Your day; habit slot on Today; missed → flexible → done late → streak +1 and "Done late"; on-time line and nudge; schedule choice both ways; 320px reflow; `vite build`.
