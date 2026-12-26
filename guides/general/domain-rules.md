# Domain rules

The rules every app must agree on. The API implements them as pure functions (unit-tested with fixtures); web and
mobile only display their results. Source: the tis3a PRD (sections 4–6). Numbers in **bold** are fixed product values.

## Time and dates

- Every timestamp is stored in UTC. Every "day" is a **local date** in the user's IANA timezone, fixed at write time.
- A week runs from the user's week-start day (default **Monday**) for 7 days. "This week" = the week containing today's
  local date. The wrap-up day is the last day of the week (default Sunday).
- A week-start change applies at once while no week from today on is planned. Otherwise the planned weeks keep their
  start: the new day applies from its first occurrence after the latest planned week, and the 1–6 days before it form
  one **short week**.
- **First week**: it starts the day onboarding ends, never before, and runs to the day before the first week-start day.
  Onboarding sets the week start to Sunday; the user changes it while planning the first week. Someone who joins after Isha
  plans from the next day, so on the last day of a week they plan the next one.
- **Only next week is planned** (a first plan made on the last evening of a week): Week opens on next week, with a way back
  to this one, and Today says when it starts. Neither asks for a second plan.
- A short week (the first one, or the one before a week-start change) is planned and wrapped up like any other. Its focus
  target is the weekly target × days / 7, rounded to 30 minutes (at least 30).
- Clock times are shown `HH:MM`, 24-hour, Latin digits, isolated LTR inside Arabic text.

## Prayers and blocks

- Five prayers: Fajr, Dhuhr, Asr, Maghrib, Isha. Times are computed from the user's latitude, longitude, timezone,
  calculation method (default ISNA; onboarding sets the one of the city's country, or the Muslim World League where it has
  none), Asr juristic method (default Shafi'i) and a high-latitude rule (default
  "middle of the night", angle-based where valid). Fixtures: Algiers, London, Oslo (summer and winter).
- **Mosque minutes**: the user can move each prayer by up to **30** minutes, earlier or later. Everything reads the moved time:
  blocks, gaps, reminders, the close. Minutes that would break a day (two prayers crossing, Isha past midnight) are left out
  of that day.
- A **prayer gap of 30 minutes** follows each adhan. No block runs inside it.
- Ten named blocks per day, in order: `before_fajr`, `after_fajr`, `before_dhuhr`, `after_dhuhr`, `before_asr`,
  `after_asr`, `before_maghrib`, `after_maghrib`, `before_isha`, `after_isha`.
  - `before_fajr`: 00:00 → Fajr. `after_isha`: Isha + 30 min → 24:00.
  - Between two prayers P and N: the window runs from P + 30 min to N. Its last
    `before = min(60, round(0.4 × window))` minutes are `before_N`, the rest `after_P`. When `before < 30`, there is no
    `before_N` block that day and `after_P` takes the whole window.
- Each block is **Focus** or **Rest** per user. Default Rest: `before_fajr`, `before_asr`, `before_maghrib`,
  `after_isha`; all others Focus. A change applies from today.
- **Day without focus**: weekdays the user keeps free, six at most (none by default). Every block of them is Rest, so no session
  is planned there; the weekly target does not change, the other days carry it. A timer or a divided block still works.
- **Divided block**: the user can divide a block that is not over, of today or of a coming day of this week, between areas and rest, in parts
  (steps of 15 minutes in the apps). The parts follow each other from the block's start, or from the minute it was first
  divided when it was already running; what passes the block's end is cut and the time after the last part stays open. It counts **for that day only**
  and goes before the block's Focus/Rest and the plan's area; the settings, the plan and the other blocks do not move, and no timer
  is started, switched or stopped by it. What was suggested is stored beside what was chosen, so suggestions can learn from it later.
- "Now" is in exactly one of: a block, a prayer gap ("{Prayer} · prayer time"), or after the last block.
- A prayer warning shows **15 minutes** before the next prayer; a timer whose planned end passes the next prayer shows
  "Ends HH:MM — after {Prayer}". Nothing is ever stopped automatically.

## Areas, tasks, points

- An area has a name, one of **8 swatches** (violet, slate, ochre, rose, forest, teal, brick, khaki), optional
  sub-categories and a position. A new area gets the first unused swatch.
- A task belongs to an area (and optionally a sub-category) with flags `thisWeek`, `goal`, `done`.
  Derived state, in this order: **done** (marked done) → **parked** (its area has 0 points this week) → **in progress**
  (has at least one session) → **pending**.
- A week plan holds: a goal sentence (**≥ 10** characters), goal task IDs, exactly **9 points** (integers ≥ 0) across
  areas, and a schedule mode: `arrange` ("Arrange it for me") or `own` ("Just my hours"). On the current week, a task
  marked as a goal after the plan was made is listed with its goal tasks.
- **Planning a week** starts from the points and the mode of the week before (a first plan starts from none). When that week was
  never reviewed, its open this-week tasks are listed, all ticked; an unticked one leaves the week and stays in its area. The apps
  can switch a block between Focus and Rest there: it is the block setting, so it applies from today to every day.
- Planned hours per area = `round(points ÷ 9 × weeklyTarget × 2) ÷ 2` (target default **19 h**; a short week uses its own).
- **Arrange**: the week gets sessions that add up to each area's planned hours, one per focus block, in 30-minute steps. The next
  session goes to the day with the least so far (ties: earlier day), in its longest free block (ties: earlier start), for the
  area with the most hours left, one not on that day yet if possible (ties: area order). Sessions are **90** minutes at most,
  30 more at a time only when the week would not hold the hours. 0-point areas get nothing. Only the time still ahead when the
  plan was made is used, and a rebalance places again only what is ahead of it. A session is an amount, at any time of its
  block; the rest of the block is free. Hours that find no room are named on the planning page.
- **Own**: blocks stay unassigned; Today offers areas with points, sorted by hours left this week.
- **Rebalance**: a new 9-point set, different from the current one, applies from today to the week's end. Earlier days
  keep the points they were planned with. Each rebalance is stored with its day, minute, before and after.
  `pointsOnDay(day)` = the points in force that day.

## Sessions and the timer

- One active timer per user, stored on the server (start time, target length or open, paused time). Elapsed time is
  always `now − startedAt − pausedSeconds`; client ticks never count time.
- Durations offered: Open (counts up), 30 m, 1 h, 1 h 30 m, 2 h (count down, then "+MM:SS" over time).
- Stop saves a session: real start, `round(seconds ÷ 60)` minutes, area, optional sub-category and task, and the block
  it **started** in. Under **300 seconds** nothing is saved; the client offers Undo for 5 s (restarts the same timer).
- A "this session only" change picks another area/task without touching the plan.
- Manual log: today or an earlier day of the current week (max **7 days** back), preset or custom start–end. Rejected:
  end ≤ start, end in the future, overlap with another session.
- Recommendation for the current focus block: the block's area (arrange) and its next task: goal tasks first, then the
  oldest open task (`thisWeek`, not done). In a divided block it follows the part holding now, in both modes and without a
  plan; nothing is recommended in a rest part or in open time.

## Notes

- A note is one line not to forget (**1–200** characters), on an area or general. It has no date, priority or timer.
- It stays until it is ticked off, whatever the day. While a timer runs, Today shows the notes of its area.
- A note can become a task of this week in its area; the note is ticked off with it.

## Habits

- A habit has a name, a swatch, a block and a length of **30, 60 or 90** minutes. Window: in a `before_*` block it ends
  at the prayer; otherwise it starts with the block. Length never exceeds the block.
- First day: the day it was added, or the next one when its window was already over. Until then it "starts tomorrow": never
  missed, not in the evening review. Doing it that evening still counts, on time.
- Check-off is for today, and for yesterday until today's Isha (while closing it); after the window end it is recorded **late**
  (still counts), so yesterday always is. Undo in the same time.
- Status today: upcoming → now → done / late → missed its time (after the window, not done). A habit that missed its time stays
  doable for the rest of the day; checking it then records it late.
- Forgiving streak: walking back from today, **one** missed day per week is forgiven (a "rest day"); a second miss in
  the same week ends the streak at the first miss. Best streak = longest such run. Consistency = done days ÷ days since
  the first check-off.
- Slipping (P2): **3** or more late check-offs in the last 7 days.

## Daily Close and wrap-up

- The Daily Close is offered from Isha until **the next day's Isha**: a day the user worked and left open is offered the morning
  after, and can be left as it is. The day replays on a sky from Fajr to Isha, then its focused hours, its undone habits to tick
  and an optional line (≤ 280 chars). It ends on the share image (none on a day without sessions) and tomorrow's
  first focus block; the closed day keeps its line and that block on Today.
- The **first close** after the first plan is led by the guide, one step at a time (habits, line, close), on the evening of the
  first planned day or whenever a day is first closed after it. Later closes show the whole form at once.
- A close can be undone until it locks at the next day's Isha.
- Share image: Story 1080×1920 or Post 1080×1440, signed URL valid **15 minutes**. It says only how long the user focused and on
  which date, never on what: no areas, tasks, habits, streak or note. A desk at a window: the light is the one of the prayer after
  which most of the focus was, each started hour puts one more thing on the desk (up to 8), and tis3a's address is under it.
- Wrap-up = the week replayed (each day brings its line, and its work fills the nine points; short, can be skipped) → Recap
  (per-area logged vs planned, the days, the best day and time after a prayer, a kept habit) → the goal's verdict → Carry over
  (only when tasks are open: every open this-week task ticked by default; unticked ones leave the week) → Next week (plan form
  prefilled with this week's points, next to what each area got) → the share image of the week.
- The **first wrap-up** after the first plan is led by the guide, one step at a time. Later ones show the recap, the verdict and
  the open tasks on one page.
- After a week under **half** its hours, next week's plan offers fewer weekly hours. Taking them changes the setting itself.
- Share image of a week: as a day's, with the hours and the dates only. Seven plants on the desk, one per day, grow with the hours.
  None for a week without sessions.
- Goal verdict: achieved / partly / not. Hint when "achieved" has open goal tasks, or "not" has all goal tasks done.

## Insights

- Periods: last 30 days (the default), the last 3 months and the last 12 months from the first of a month, or a custom range of
  up to 366 days. One period filters the whole page, habits included.
- The record starts on the first planned week or session: figures count days from there, and a record of up to 7 days is
  "your first week".
- Cards: the total, the area that grew most (else the one with the most time; the user can put any area on it), the best prayer
  period, the best day, and the last weekly goal reached. A card without data is left out.
- Focused time = sum of session minutes. Active day = elapsed day with ≥ 1 session. Average session = minutes ÷ count.
- Planned time per area = for each day with a plan, `plannedHours(pointsOnDay) ÷ the days of its week`, summed.
- Six prayer periods (before Fajr … after Isha) from that day's prayer times; a session's minutes are split across the
  periods it overlaps; it counts (sessions, average) in the period it started.
- Habit rate = days done (on time or late) ÷ days on record, from the habit's first day.
- A comparison with the previous period is shown only when both periods are fully on record.
- Observations (rule-based, only above their threshold): one period ≥ 40 % of focus (≥ 3 sessions); plan gap ≥ 1 h
  and ≥ 30 %; habit steady ≥ 85 %, weak < 60 %, late ≥ 3.

## Prayer reminders

- Per user: master switch, one toggle per prayer (all on by default), lead time **0, 5, 10, 15 or 30** min (default 15),
  mute until next Fajr (P2).
- Each enabled prayer gets at most one reminder per day, never after the prayer time has passed.
- Delivery: Web Push (web), Expo push (mobile); an in-app banner when the app is open or permission is denied.
  With a running timer the notification offers Pause and Stop.
