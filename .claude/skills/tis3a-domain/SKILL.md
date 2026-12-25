---
name: tis3a-domain
description: The tis3a product rules in short form: prayers and blocks, 9 focus points, allocation, rebalance, timer, habits and forgiving streaks, Daily Close, wrap-up, insights, reminders. Use when code touches any product rule.
---

# tis3a product rules (short form)

Full rules: [domain-rules](../../../guides/general/domain-rules.md). The API computes them as pure functions; clients only display results.

- **Time**: store UTC instants; a day is a local date in the user's IANA zone; a week starts on the user's week-start day (default Monday).
  Clock times `HH:MM`, 24 h, Latin digits.
- **Blocks**: 5 prayers (adhan lib, ISNA default). 30-minute prayer gap after each adhan. 10 blocks: `before_fajr` (00:00→Fajr) …
  `after_isha` (Isha+30→24:00). Between prayers P→N: the window P+30→N; its last `min(60, round(0.4 × window))` minutes are `before_N`
  (dropped when < 30). Each block is Focus or Rest per user.
- **Divided block**: a block of today or a coming day of this week, split between areas and rest, for that day only; it goes before Focus/Rest and the plan, moves
  nothing else, and is stored beside what was suggested. The recommendation follows the part holding now.
- **Now** is a block, a prayer gap ("{Prayer} · prayer time") or night. Prayer notice 15 min before; "ends after {Prayer}" when a
  timer would cross it. Nothing stops automatically.
- **Points**: exactly **9** integers ≥ 0 per week. Planned hours = `round(points/9 × target × 2)/2`, target 19 h default.
- **Arrange**: sessions (90 min at most) that add up to each area's hours, spread over the week; 0-point areas get none. **Own**: no allocation,
  areas offered by hours left.
- **Rebalance**: a different 9-point set from today to the week's end; earlier days keep their points (`pointsOnDay`).
- **Task state**: done → parked (area 0 points) → in progress (has a session) → pending.
- **Timer**: one per user, on the server; elapsed = now − startedAt − pausedSeconds; < 300 s is discarded (Undo 5 s); the session is
  filed in the block it started in. Manual log: this week, ≤ 7 days back, no overlap, not in the future.
- **Notes**: one line (1–200 characters) on an area or general, no date; stays until ticked off; can become a task of this week.
- **Habits**: 30/60/90 min in a block (before-blocks end at the prayer); late = checked after the window; streak forgives **one** miss
  per week; consistency = done ÷ days since first check.
- **Daily Close** from Isha to the next day's Isha (yesterday can be closed, its habits ticked); share image: only the focused time over a desk at a window, story 1080×1920 / post 1080×1440, signed link 15 min.
- **Wrap-up**: recap (logged vs planned, priority gap) → carry-over (all ticked) → next plan (prefilled points); verdict
  achieved/partly/not with the mismatch hint.
- **Insights**: periods split by the day's prayers; planned time uses `pointsOnDay`; comparisons only when both periods are on record;
  one period (30 days, 3 months, a year, custom) for the cards and the habits; observations only above their thresholds.
- **Reminders**: per prayer, lead 0/5/10/15/30 (default 15), at most once per prayer per day, never after the prayer.
- **Tone**: no score, no guilt, no red for misses.
