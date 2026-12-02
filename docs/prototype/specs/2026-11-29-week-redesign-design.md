# Week redesign — design

**Status:** approved 2026-11-29 (phase 1–2 proposal + refinements) · **Rule:** presentation only; no history storage, cross-week comparison, drag-to-reschedule or new planning flow.

## Structure
1. **Header:** `‹ Week 27 · 30 Jun – 6 Jul ›` + `This week`. Summary: **11h of 19h focus target** (bar, "58% of the hours target") — explicitly a logged-hours target, not completion of every commitment. Supporting: `9 sessions · active 2 of 2 days so far · 5 days ahead` (future days never count as inactive).
2. **Time log** (full width): seven days; range = earliest Fajr of the displayed week − 1h (floored) → 24:00, Night band only when needed. Logged sessions = solid labelled blocks (area if ≥18px tall, + task if ≥36px; otherwise no text, details on hover/tap). Focus blocks = faint hatched bands behind. Prayers = thin line with a dot. Legend states all three. Empty days: "ahead" (future) / "nothing logged" (past). Log session kept. Phones (<640px): day tabs, one day at a time, today first.
3. **Weekly plan** (main column): goal objective + `Goal · N of M tasks done` + which areas hold the goal tasks → Areas (points · hours of planned · bar), tasks once each with one circle = **done** everywhere; badges `Goal`, `Worked on` (has sessions, not done), `Parked`; not-this-week tasks folded in `Not this week (n)`; Rebalance + Edit per area; rebalance history as one compact line under Areas.
4. **Side:** Habits (compact; done = filled ✓, **done late = filled ✓ with an amber corner dot** — complete, just late; missed = ×; ahead = dashed; one-line key), When you focus (blocks by hours; unused focus blocks named on one line).
5. **Wrap-up:** current week before Sunday → quiet line "The week closes Sunday" + `Wrap up the week` (ghost). Sunday → primary. Upcoming week view → "not planned yet · next week's plan is made in the wrap-up" + `Open the wrap-up` (navigates only; nothing created). Previous week → "Week 26 isn't kept in this prototype".

## Deterministic checks
`?day=mon…sun` moves the simulated date within the week (Sunday wrap-up). All states validated in check-flows (current / previous / upcoming week, Sunday, rebalance, task states, habit states, phone).
