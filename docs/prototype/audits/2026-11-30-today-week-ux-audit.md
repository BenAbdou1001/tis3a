# Miqat prototype — UI/UX validation: Today ↔ Week

**Date:** 2026-11-30 · **What this is:** a check of the prototype's design against four questions:
- **Information hierarchy:** what the user sees first, second, and never.
- **Data presentation:** whether figures, charts and states are readable and mean the same thing everywhere.
- **Existing functionality:** what works, what's partial, and what looks real but isn't.
- **User journey:** whether plan → do → review flows naturally between Today and Week.

**Out of scope:** production concerns (persistence, validation, data integrity, undo models, edge-case data). The frozen clock, mock sign-in and stub share/export are accepted prototype behavior.

**Evidence:**
- Full-page screenshots at 1440px and 390px of Today (afternoon, evening, running), Week, Close the day, and the wrap-up.
- Clicking through the flows with `?now=`, `?day=`, `?scenario=`.
- Reading the source where behavior needed confirming.

---

## Verdict

The **Today** screen is strong and close to validated. It has one clear primary action (the focus card), a scannable agenda built around the prayers, and the right supporting cards.

The **Week** screen has the right content in the wrong order. It opens with the time log, a look back, so the plan (goal, areas, tasks), which is what Week is *for*, starts below the fold on desktop and about 1,000px down on a phone. Week also never shows *which area goes in which block*, yet that is exactly what Today shows. So the two screens don't visibly describe the same plan.

The **journey** works from Today to Week: hours, sessions and goal progress agree. It breaks from Week to Today: rebalancing, or creating areas in the wrap-up, has no visible effect on Today, and the wrap-up's schedule preview doesn't match what Today shows.

---

## 1. Information hierarchy

### Today — good
- **Order is right:** greeting/date → focus card (block, area, task, Start) → agenda → side cards (Habits, This week). The focus card is clearly dominant: biggest type, the one filled primary button.
- **Phone order** (focus → habits → agenda → this week) matches priority, with no sideways scroll.

**Fix:**
- **The header line is overloaded.** "5h · 4 sessions today · Habits 1 of 3 · Asr 16:30 in 2h 10m" puts four facts in one grey line. The next-prayer countdown is the most time-sensitive and is buried at the end. Also, "5h" is repeated in the This week card ("Today +5h"). Suggest: header = date + greeting + next prayer only; let the cards carry the counts.
- **"Close today" sits in the header from morning onwards** with the same weight as an anytime action. Before Maghrib it competes with the focus card for no reason. Showing the Evening review card after Maghrib is enough.
- **The This week card is last** (right column bottom on desktop, last on phone). It's the only link from Today to the plan. Its goal progress bar sits empty at "0 of 3", which reads as nothing until a task is done. Today's contribution ("Today +5h · Bakeit 4h · Content 1h") is the most motivating line, but it's set as small muted text.

### Week — needs reordering
Current order: summary → **time log (≈700px tall)** → weekly plan + habits + when you focus.

- **The plan sits below the log.** On a planning screen, the goal and areas should come first, after the summary. On a phone the goal starts about 1,000px down (screenshot `week-phone`).
- **The time log is shown at full size for days that haven't happened.** On Tuesday, 5 of 7 columns are empty hatching labeled "ahead". The grid has the most visual weight on the page while holding the least information.
- **Habits and "When you focus" sit beside the plan** on desktop but fall to the very bottom on a phone, after "Wrap up the week". That's fine, but the wrap-up action should be the last thing on the page, not a line in the middle of the plan card.
- **Area rows put points and hours in one muted string** ("4 pts · 7.5h of 8.5h"). Hours done vs planned is the figure people check most, and it's the weakest text in the row.

### Close the day — mostly good
- The three big stats, the habits to tick, "Worked on today, not done" and "Tomorrow starts with…" make a clean, calm order.
- **"12 days · Streak" is the largest colored number** but it's the Quran habit's streak, not a "day" streak. It's the most prominent figure and the least accurate.
- **"What you built today"** (a row of colored squares) has no key. The user can't tell that a square = 30 minutes or which color is which area.

### Wrap-up — fine structure, weak preview
- Recap → Carry over → Next week as tabs plus Next/Back is clear.
- **The "Start week 28" button is above the "Back" button** and on a different line, so the step navigation splits in two.
- **The schedule preview grid has no area names or legend.** It's colored cells only, so it can't actually be read (screenshot `wrapup-plan`).

---

## 2. Data presentation

| What | Today | Week | Issue |
|---|---|---|---|
| Block → area plan | Each block labeled with its area (dot + name) | Generic hatched "Focus block (planned)" bands, no area | Week never shows the plan Today follows. Add the area color or name to the bands, or a per-block legend |
| Hours | "11h of 19h" + bar | "11h of 19h · 58%" + bar | Consistent ✓ |
| Goal | "Goal · 0 of 3 tasks done" + empty bar | Same | Consistent ✓; the empty bar reads as broken at 0. Show the 3 goal tasks as ticks instead |
| Habit whose time passed | "Missed 15:30 · do it today" in warning color | "today open", dashed circle | Same state, two words, two tones. Pick one ("Missed its time · still open today") |
| Late habit | "Done late" | Filled ✓ with an amber dot | OK, but the legend "amber dot: late" doesn't mention dashed = ahead/open |
| Task markers | "Goal task" badge | "Goal" badge, "Worked on", "Parked" | Pick one label for goal |
| Parked area | Not shown; a parked area can still be the planned area of a block | Amber "0 pts · parked" | Today can send you to a parked area |
| Short sessions in the grid | — | A 30-minute session renders as an unlabeled bar (Tue 13:35) | Fine on hover only; acceptable |
| Prayer lines | Labeled rows with time and countdown | Thin unlabeled lines with dots | In Week, prayers are almost invisible. Label at least the first column, or on hover |
| Wording | Area, Focus time, Rest | Area, Focus block | Task editor says **"Category"**; area/habit editor says **"Kind: Area — focus time / Habit — daily"**. Use Area · Habit · Focus · Rest |

**Bug seen on screen:** during the 30 minutes after each adhan (the gaps between blocks, for example 20:11–20:41), Today's focus card shows **"Before Fajr · until 04:45 · Rest time"**. The current block falls back to the first block of the day (`data.ts:142`). The prayer gap needs its own state, such as "Maghrib · prayer time · After Maghrib starts 20:41".

---

## 3. Existing functionality

**Works and reads well:**
- Start with duration chips, and a countdown that shows time over.
- Pause/Resume, and Stop → inline "Finished …?" question.
- The live timer in the sidebar and on the phone top bar, across pages.
- "Under 5 minutes — not saved · Undo".
- The prayer warning ("Ends 16:40 — after Asr").
- Checking habits off in three places (Habits card, agenda, Close the day) that stay in sync.
- The habit sheet.
- The Week habit dots.
- "Just my hours" mode, where Today asks which area and shows hours left.
- Rebalance with a running total and history.
- The wrap-up steps.
- Empty-day state.
- Phone layouts.

**Partial — works, but the journey is incomplete:**
- **Log past work** (tap a block) can't pick a task, so logged time never moves a task or the goal. From Week, "Log session" opens *today's current block* only, not the day you'd want.
- **Change ("Work on something else")** applies picks immediately, has only a "Done" button, and there's no "back to plan".
- **Completing a task:** possible from Week (circle) or after a session (Finished?). There's no done control in the task editor or on the Today card.
- **Adding a task:** only from the global "+" in the sidebar or top bar. Week's area rows have Edit but no "Add task".
- **The goal** can only be written in the wrap-up. There's no way to see or edit the goal's tasks from Week beyond the badges.

**Looks real, but does nothing** (fine for a prototype, but testers will be misled — label or disable these):
- **Edit area → Save changes:** shows "Updated …", nothing changes. **Archive** shows "… archived", nothing changes.
- **Settings → "Week starts on":** no effect.
- **"Arrange it for me":** the copy promises "Miqat places your areas into your focus blocks from the points", but blocks are fixed in seed data. Points never move them.

---

## 4. User journey

### A. Plan the week → do it today — **breaks**
1. Wrap-up → set points → "Arrange it for me" preview → Start week. The preview shows, for example, Tue After Fajr = **Content**, while Today shows After Fajr = **Bakeit**.
2. Mid-week: Week → Rebalance (Content 2 → 0). Week shows Content "parked". Today at 12:00 still says "Content · Newsletter…, Start".
3. A new area added in the wrap-up never appears as planned in any Today block.
4. Today never says *why* this task: goal task first, then oldest, within the block's area.

**What's needed to validate this journey:** Today's block areas should follow the points (even with a simple rule), the preview should be what Today will show, and one line on the focus card should give the reason ("Goal task · Bakeit block from this week's plan").

### B. Do the work → see it in Week — **works**
Start/Stop, or log past work, and the session appears in the agenda, the Week time log, area hours, the summary, and "When you focus". The numbers agree across both screens. The weak points:
- Logged work without a task (see 3).
- Work on a "not this week" task: its hours count, but the "Worked on" badge is hidden inside the folded "Not this week" group, and carry-over doesn't list it.

### C. Close the day — **works, with two gaps**
The evening review card leads to the Close the day dialog, then the header shows "Day closed · Undo". The gaps:
- After closing, everything still works (Start, habits), so "closed" has no visible effect.
- The "line for future you" isn't shown anywhere later, including the week wrap-up. So the prompt promises something the journey doesn't deliver.

### D. Wrap up the week → next week — **confusing at the end**
Recap → Carry over → Next week → "Start week 28" lands on Today with the toast "Week 28 planned". But you're still in week 27: Week shows "Week 27", this week's 11h, and the *new* goal. On Sunday, the "Your week ends tonight · Wrap up" card is still there afterwards.

Also note:
- The wrap-up can be opened (ghost button) and completed on any weekday. Doing so replaces the current week's plan.
- The recap has hours, priority gap and the goal verdict, but no habits and nothing from the daily closes. The weekly review doesn't draw on the daily reviews.

**For the prototype:** after "Start week", show a clear "Week 28 is ready · starts Mon 7 Jul" state on Today and Week, and hide the wrap-up prompt once it's done. Don't let a weekday wrap-up overwrite the visible week.

---

## 5. What to change, in order (UI/UX only)

1. **Reorder Week:** summary → weekly plan (goal, areas, tasks) → time log → habits / when you focus → wrap-up action last. Consider collapsing the time log to the past days plus today.
2. **Show the block plan on Week:** area color or name in the focus bands, so Week and Today visibly describe the same plan.
3. **Make plan → Today visible:** block areas follow points (simple rule is fine), the wrap-up preview equals what Today shows (with a legend), and a one-line reason on the focus card.
4. **Handle the prayer gap** on the focus card (currently "Before Fajr · until 04:45").
5. **Label stubs honestly:** area edit/archive, Week-starts-on, and the "Arrange it for me" promise until item 3 lands.
6. **Finish the wrap-up ending:** a "Week 28 ready" state, the prompt hidden after wrap-up, no overwrite of the visible week from a weekday wrap-up.
7. **Unify words and states:** Area/Category, Goal/Goal task, and Missed/open for habits.
8. **Today header:** trim to date, greeting and next prayer; move "Close today" out of the morning header.
9. **Close the day:** name the streak's habit (or drop it), add a key to "What you built today", and show the note in the weekly recap.
10. **Small journey gaps:** a task picker when logging past work, "Add task" on Week area rows, a Back-to-plan control after Change, and the Wrap-up's Start/Back on one row.
