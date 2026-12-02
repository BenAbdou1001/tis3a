# Today redesign — design

**Status:** approved by the owner 2026-11-29 (proposal + refinements) · **Applies to:** `src/app/today.tsx` and what it needs
**Rule:** presentation redesign. No new scheduling behaviour; existing business rules stay.

## Intent
Today is a daily command center: what to focus on now, how the day is structured around the prayers, which habits are left, how today moves the weekly goal, and a review once the day winds down.

## Layout
- **Header:** greeting by time ("Good morning / afternoon / evening, Ahmad") + date; one plain overview line: `5h · 4 sessions today · Habits 1 of 3 · Asr 16:30 in 2h 10m`. Before Maghrib a quiet **Close today** button sits in the header; a subtle "Day complete" mark appears when every habit is done and no focus block is left.
- **Desktop (≥1024px):** main column = Focus panel, then Day agenda; side column (340px) = evening review (after Maghrib), Habits, This week.
- **Mobile:** its own order: Focus → (review) → Habits → Day agenda → This week. No horizontal scroll anywhere; the agenda is vertical.

## Focus panel (primary)
- Context row: block + `until HH:MM`, a state tag (Ready · Running · Paused · Saved).
- Area (dot + name) with `Goal task` badge when the task is in the goal and `this session only` when changed; task title large; task description when it has one.
- States (`data-state`): `ready`, `running` (timer is the dominant element, 44px mono; countdown shows a progress bar and `ends HH:MM`), `paused` (timer dimmed, "Paused" tag, **Resume** primary), `saved` (inline: `Saved · 32m · Bakeit` and, with a task, `Finished "<task>"? Yes, done / Not yet`; without a task, `Next`), plus the existing `habit`, `pick` (Just my hours), `rest`.
- Actions: ready → **Start** (primary), duration Segmented, **Change**, **Edit task**. Running → Pause, Stop.
- **Prayer awareness:** within 15 min of the next prayer: `Asr in 12 min`. If the chosen duration (ready) or the countdown (running) ends after the next prayer: `Ends HH:MM — after Asr 16:30`. Nothing is interrupted or shortened automatically.
- **Inline confirmation:** on Today the finish question lives in the panel; the shell dialog only appears when the stop happened on another page. Answering only marks the task done or not; the session was already saved once by Stop. Starting a new session while the question is open answers it "Not yet".

## Day agenda (replaces the rail)
- Time-blocked: one group per prayer block (time gutter, label, Focus area / Focus time / Rest), prayers as anchor rows between blocks (`Asr 16:30`, `in 2h 10m` on the next one).
- Inside a block: today's sessions at their start time (tap → existing session dialog with delete/undo) and habits at their fixed time with a check bound to the same state as the Habits list. A `Now 14:20` line sits inside the current block.
- Block header button keeps the existing dialog (log work here, Focus/Rest).
- Past blocks collapse into `Earlier today · 4 sessions · 5h` (expandable, `aria-expanded`).

## Side
- **Habits:** title sub `1 of 3 done`; missed habits sort first; same rows and states as before.
- **This week:** goal (2 lines), `Goal · N of M tasks done`, weekly hours `11h of 19h` with bar, today's contribution `Today +5h · Bakeit 4h · Content 1h` and goal tasks worked on today, **Open week**.
- **Evening review (after Maghrib):** a panel with today's figures, missed habits count, unfinished worked-on tasks, and **Review and close** → existing Close-the-day dialog, which gains "Worked on today, not done" and "Tomorrow starts with After Fajr · <area> · <task>" (read from the plan). Closed state keeps Undo.

## Deterministic states
`?now=HH:MM` (exists) + `?scenario=empty|complete`: `empty` = no sessions today and no habits done; `complete` = all habits done. The seven states (empty, normal, active, paused, upcoming prayer, completed, review) and their transitions are checked in `check-flows.mjs`.
