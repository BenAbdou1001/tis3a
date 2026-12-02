// insights-model.ts — pure calculations behind the Insights page. No .tsx imports,
// so scripts/insights.test.mjs can load it with node --test.
//
// Days are indices relative to this week's Monday (the same `day` a Session carries):
// 0 = this Monday, -1 = last Sunday, -7 = last Monday. A Span is inclusive.
//
// Calculation rules (also shown on the page under "How Insights calculates"):
// • Focused time  = sum of logged session minutes. Completed tasks never count as time.
// • Active day    = a recorded, elapsed day with ≥1 session.
// • Avg session   = focused minutes ÷ sessions.
// • Planned time  = per day, plannedHours(points that day was planned with) ÷ 7, summed per area.
//                   Rebalances apply from their day on (pointsOnDay). Only days with a stored plan count.
// • Prayer period = a session's minutes are split across the periods it overlaps, using that
//                   day's prayer times; it is counted (sessions, average) in the period it started.
// • Habit rate    = days done (on time or late) ÷ days with a record. Days before a habit
//                   existed have no record and aren't counted; today counts only once it's done.
// • Comparison    = only when every elapsed day of both periods is on record.

import { plannedHours, pointsOnDay } from "./model.ts";
import type { Session, Points, RebalanceEvent, Habit, HabitDay, Prayer } from "./model.ts";

export interface Span { from: number; to: number }

export const spanDays = (s: Span) => { const out: number[] = []; for (let d = s.from; d <= s.to; d++) out.push(d); return out; };
export const clip = (s: Span, lo: number, hi: number): Span | null => {
  const from = Math.max(s.from, lo), to = Math.min(s.to, hi);
  return from <= to ? { from, to } : null;
};
const inSpan = (s: Span | null, d: number) => !!s && d >= s.from && d <= s.to;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** What the store holds for a span: sessions & plan exist for days 0…today only. */
export function coverage(span: Span, today: number) {
  const elapsed = clip(span, -Infinity, today);            // days that have happened
  const recorded = elapsed ? clip(elapsed, 0, today) : null; // …and are on record
  const n = (s: Span | null) => (s ? s.to - s.from + 1 : 0);
  return { elapsed, recorded, elapsedDays: n(elapsed), recordedDays: n(recorded), complete: n(elapsed) > 0 && n(elapsed) === n(recorded) };
}

/** The equivalent earlier period: same length, ending the same distance into it (this week Mon–Tue → last week Mon–Tue). */
export function previousSpan(span: Span, today: number): Span | null {
  const e = clip(span, -Infinity, today);
  if (!e) return null;
  const len = span.to - span.from + 1;
  return { from: span.from - len, to: e.to - len };
}

export function focusStats(sessions: Session[], span: Span | null) {
  const mine = sessions.filter((s) => inSpan(span, s.day));
  const minutes = sum(mine.map((s) => s.minutes));
  return { sessions: mine, minutes, count: mine.length, activeDays: new Set(mine.map((s) => s.day)).size, avg: mine.length ? minutes / mine.length : 0 };
}

/** Planned minutes per area over the days of `span` that have a stored plan (this week: 0…6). */
export function plannedMinutes(points: Points, rebalances: RebalanceEvent[], span: Span | null, targetHours: number): Record<string, number> {
  const out: Record<string, number> = {};
  const s = span && clip(span, 0, 6);
  if (!s) return out;
  for (const d of spanDays(s)) {
    const p = pointsOnDay(points, rebalances, d);
    for (const [a, pts] of Object.entries(p)) out[a] = (out[a] ?? 0) + (plannedHours(pts, targetHours) * 60) / 7;
  }
  return out;
}

// ── Prayer periods ───────────────────────────────────────────────────────────
export const PERIOD_LABELS = ["Before Fajr", "Fajr – Dhuhr", "Dhuhr – Asr", "Asr – Maghrib", "Maghrib – Isha", "After Isha"];
const ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

/** Six periods bounded by that day's five prayers: minutes (split on overlap), sessions and average by start. */
export function prayerPeriods(sessions: Session[], prayersFor: (day: number) => Prayer[]) {
  const rows = PERIOD_LABELS.map((label) => ({ label, minutes: 0, count: 0, startedMin: 0 }));
  for (const s of sessions) {
    const ps = prayersFor(s.day);
    const t = ORDER.map((n) => ps.find((p) => p.name === n)!.timeMin);
    const edges = [0, ...t, 1440];
    const a = s.start, b = Math.min(1440, s.start + s.minutes); // past midnight stays with this day's last period
    for (let i = 0; i < 6; i++) rows[i].minutes += Math.max(0, Math.min(b, edges[i + 1]) - Math.max(a, edges[i]));
    rows[5].minutes += Math.max(0, s.start + s.minutes - 1440);
    const at = Math.max(0, edges.findIndex((e, i) => i < 6 && s.start >= e && s.start < edges[i + 1]));
    rows[at].count++; rows[at].startedMin += s.minutes;
  }
  return rows.map((r) => ({ ...r, avg: r.count ? r.startedMin / r.count : 0 }));
}

// ── Habits ───────────────────────────────────────────────────────────────────
export type HabitMark = HabitDay | "open" | null; // null = no record (not scheduled / before it existed)

/** One habit's mark on a day: today is live, this week reads `history`/`late` (as Week does), earlier days read `recent`. */
export function habitMark(h: Habit, day: number, today: number): HabitMark {
  if (day > today) return null;
  if (day === today) return h.doneToday ? (h.doneLate ? "late" : "on") : "open";
  if (day >= 0) { const v = h.history[day]; return v == null ? null : v ? (h.late[day] ? "late" : "on") : "miss"; }
  return h.recent[h.recent.length + (day - today)] ?? null;
}

export function habitStats(h: Habit, span: Span | null, today: number) {
  const marks = span ? spanDays(span).map((d) => habitMark(h, d, today)) : [];
  const on = marks.filter((m) => m === "on").length, late = marks.filter((m) => m === "late").length, miss = marks.filter((m) => m === "miss").length;
  const scheduled = on + late + miss;
  return { marks, on, late, miss, done: on + late, scheduled, rate: scheduled ? (on + late) / scheduled : null };
}

/** Across habits, per day: done ÷ habits with a record that day (null = nothing on record). */
export function habitDaily(habits: Habit[], span: Span, today: number) {
  return spanDays(span).map((d) => {
    const ms = habits.map((h) => habitMark(h, d, today)).filter((m) => m && m !== "open");
    const done = ms.filter((m) => m !== "miss").length;
    return { day: d, done, of: ms.length, rate: ms.length ? done / ms.length : null };
  });
}

// ── Observations ─────────────────────────────────────────────────────────────
export interface Observation { id: string; text: string; basis: string }
export interface ObsInput {
  periodLabel: string;
  focus: ReturnType<typeof focusStats>;
  prev: ReturnType<typeof focusStats> | null;  // only when both periods are fully on record
  periods: ReturnType<typeof prayerPeriods>;
  areas: { name: string; logged: number; planned: number; hasPlan: boolean }[]; // minutes, planned = to date
  habits: { name: string; stats: ReturnType<typeof habitStats> }[];
}
const h1 = (m: number) => `${+(m / 60).toFixed(1)}h`;

/** Deterministic rules; each fires only when its data threshold is met. */
export function observations(x: ObsInput): Observation[] {
  const out: Observation[] = [];
  // 1. Where in the prayer day the time went: ≥3 sessions and one period holds ≥40%
  if (x.focus.count >= 3 && x.focus.minutes > 0) {
    const top = [...x.periods].sort((a, b) => b.minutes - a.minutes)[0];
    const pct = Math.round((top.minutes / x.focus.minutes) * 100);
    if (pct >= 40) out.push({ id: "period", text: `${pct}% of your focus time fell ${top.label === "Before Fajr" || top.label === "After Isha" ? top.label.toLowerCase() : `between ${top.label.replace(" – ", " and ")}`}.`,
      basis: `${h1(top.minutes)} of ${h1(x.focus.minutes)} across ${x.focus.count} sessions, ${x.periodLabel}` });
  }
  // 2. Plan vs log per area: gap ≥1h and ≥30% of the larger figure. Largest under and largest over.
  const gaps = x.areas.filter((a) => a.hasPlan).map((a) => ({ ...a, gap: a.logged - a.planned }))
    .filter((a) => Math.abs(a.gap) >= 60 && Math.abs(a.gap) >= 0.3 * Math.max(a.logged, a.planned));
  const under = gaps.filter((a) => a.gap < 0).sort((a, b) => a.gap - b.gap)[0];
  const over = gaps.filter((a) => a.gap > 0 && a.planned > 0).sort((a, b) => b.gap - a.gap)[0];
  if (under) out.push({ id: "under", text: `You planned more time for ${under.name} than you logged.`, basis: `${h1(under.logged)} logged vs ${h1(under.planned)} planned so far` });
  if (over) out.push({ id: "over", text: `${over.name} got more time than planned.`, basis: `${h1(over.logged)} logged vs ${h1(over.planned)} planned so far` });
  const unplanned = x.areas.filter((a) => a.hasPlan && a.planned === 0 && a.logged >= 30).sort((a, b) => b.logged - a.logged)[0];
  if (unplanned) out.push({ id: "unplanned", text: `You logged time on ${unplanned.name}, which had no points.`, basis: `${h1(unplanned.logged)} logged, 0h planned` });
  // 3. Habits: ≥5 days on record. Steadiest at ≥85%, weakest below 60%, late ≥3 times.
  const rated = x.habits.filter((h) => h.stats.scheduled >= 5);
  const best = [...rated].sort((a, b) => b.stats.rate! - a.stats.rate! || b.stats.scheduled - a.stats.scheduled)[0];
  if (best && best.stats.rate! >= 0.85) out.push({ id: "habit-best", text: `${best.name} was done on ${best.stats.done} of ${best.stats.scheduled} days on record.`, basis: `${x.periodLabel}, late check-offs count as done` });
  const worst = [...rated].sort((a, b) => a.stats.rate! - b.stats.rate!)[0];
  if (worst && worst !== best && worst.stats.rate! < 0.6) out.push({ id: "habit-weak", text: `${worst.name} was missed on ${worst.stats.miss} of ${worst.stats.scheduled} days.`, basis: x.periodLabel });
  const lateH = [...x.habits].sort((a, b) => b.stats.late - a.stats.late)[0];
  if (lateH && lateH.stats.late >= 3) out.push({ id: "habit-late", text: `${lateH.name} was done after its time on ${lateH.stats.late} days.`, basis: `of ${lateH.stats.done} check-offs, ${x.periodLabel}` });
  // 4. Change vs the previous period: both fully on record, ≥3 sessions each
  if (x.prev && x.prev.count >= 3 && x.focus.count >= 3) {
    const d = Math.round(x.focus.avg - x.prev.avg);
    if (Math.abs(d) >= 10) out.push({ id: "avg", text: `Your average session ${d > 0 ? "lengthened" : "shortened"} by ${Math.abs(d)} minutes compared with the previous period.`, basis: `${Math.round(x.prev.avg)}m → ${Math.round(x.focus.avg)}m` });
  }
  return out;
}

