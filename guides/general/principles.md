# Principles

## Product

tis3a (تسعة) is a weekly focus planner for Muslims. The day is split at the five prayers, the week is planned with
**9 focus points**, and the day ends with a quiet close instead of a score. Every change is judged against these:

1. **The prayers are the calendar.** Time is planned in prayer blocks, never in fixed clock hours. Blocks move with the
   prayer times every day; nothing may assume a block starts at the same clock time twice.
2. **Points, not hours.** A week is 9 points spread across areas. Hours are derived (points ÷ 9 × weekly target),
   shown as a guide, never typed in.
3. **No score, no guilt.** No red badges, penalties, leaderboards, "you failed" copy or streak resets for a single bad
   day (one miss per week is forgiven). A missed day shows as empty, not as an error.
4. **Calm by default.** One primary action per screen. Reminders only for prayers. Sharing is the user's choice.
5. **The user owns their data.** Export and delete are self-serve; only the data listed in
   [security](../backend/security.md) is collected.
6. **Arabic first.** Arabic, right-to-left, Alexandria + Geist Mono, 24-hour times with Latin digits (as on the brand board).

## Engineering

1. **The smallest change that fully solves the issue.** No speculative abstractions, no "for later" scaffolding.
2. **The server is the source of truth.** Prayer times, blocks, plans, streaks and insights are computed by the API;
   clients render them and only compute "where is now" between refreshes.
3. **Domain rules are pure functions with tests.** Allocation, rebalance, streaks, block windows and insight rules live
   in pure code with fixtures ([domain-rules](domain-rules.md)).
4. **The stack is fixed** ([product-decisions](product-decisions.md)). A new dependency needs the owner's yes.
5. **One rule, one place.** Rules live in `guides/`; `AGENTS.md` files only link here.
6. **Generators, not hand-made folders.** Modules and features are created by their generator and kept in shape by
   the architecture checkers.
