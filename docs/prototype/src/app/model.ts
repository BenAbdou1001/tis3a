// model.ts — pure planning, session and grid logic. No imports from .tsx files,
// so node --test can load it directly (scripts/model.test.mjs).

export type Points = Record<string, number>; // areaId → points
/** day 0=Mon…6=Sun, start = minute of day */
export interface Session { id: number; day: number; start: number; minutes: number; area: string; sub?: string; taskId?: number; block: string }
export interface Task { id: number; title: string; description?: string; area: string; sub?: string | null; thisWeek: boolean; goal: boolean; done: boolean; createdAt: string }
export type TaskState = "done" | "in_progress" | "parked" | "pending";
export interface Goal { text: string; taskIds: number[] }
export type GoalVerdict = "achieved" | "partly" | "not";
export interface RebalanceEvent { day: number; minutes: number; before: Points; after: Points }
export interface GridRange { start: number; end: number }
export interface Prayer { name: string; timeMin: number }
export type HabitDay = "on" | "late" | "miss";
export interface Habit {
  id: string; name: string; color: string;
  block: string;       // prayer block it lives in
  minutes: number;     // its fixed length: 30, 60 or 90
  streak: number; best: number; consistency: number; seed: number;
  history: (boolean | null)[]; // this week, per day: done / missed / ahead
  late: boolean[];             // this week, per day: done after its time
  recent: HabitDay[];          // past days, oldest → yesterday
  lastWeek: boolean[]; doneToday: boolean; doneLate: boolean;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const pad = (n: number) => String(n).padStart(2, "0");

export const plannedHours = (points: number, totalHours = 19) => Math.round((points / 9) * totalHours * 2) / 2;
export const totalMinutes = (sessions: Session[]) => sum(sessions.map((s) => s.minutes));
export const areaMinutes = (sessions: Session[], area: string) => totalMinutes(sessions.filter((s) => s.area === area));
export const totalPoints = (p: Points) => sum(Object.values(p));

export function priorityGap(points: Points, sessions: Session[]) {
  const total = totalMinutes(sessions);
  return Object.entries(points)
    .map(([area, p]) => {
      const plannedPct = Math.round((p / 9) * 100);
      const actualPct = total ? Math.round((areaMinutes(sessions, area) / total) * 100) : 0;
      return { area, plannedPct, actualPct, gap: actualPct - plannedPct };
    })
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
}

export function goalProgress(goal: Goal, tasks: Task[]) {
  const mine = goal.taskIds.map((id) => tasks.find((t) => t.id === id)).filter((t): t is Task => !!t);
  return { done: mine.filter((t) => t.done).length, total: mine.length };
}

export function goalInsight(progress: { done: number; total: number }, verdict: GoalVerdict | null): string | null {
  const { done, total } = progress;
  if (total === 0) return null;
  if (verdict === "achieved" && done < total) return `You marked the goal achieved with ${total - done} goal tasks still open. Were they needed?`;
  if (verdict === "not" && done === total) return "All goal tasks are done but the goal wasn't reached. The tasks may not have defined it.";
  return null;
}

export function taskState(task: Task, sessions: Session[], points: Points): TaskState {
  if (task.done) return "done";
  if (!points[task.area]) return "parked";
  if (sessions.some((s) => s.taskId === task.id)) return "in_progress";
  return "pending";
}

export const pickTask = (tasks: Task[], area: string) =>
  tasks
    .filter((t) => !t.done && t.thisWeek && t.area === area)
    .sort((a, b) => Number(b.goal) - Number(a.goal) || a.id - b.id)[0];

export const finishSession = (elapsedSeconds: number) =>
  ({ save: elapsedSeconds >= 300, minutes: Math.max(1, Math.round(elapsedSeconds / 60)) });

const clock = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
export function timerReadout(elapsedSeconds: number, targetSeconds?: number) {
  if (!targetSeconds) return { text: clock(elapsedSeconds), over: false };
  const left = targetSeconds - elapsedSeconds;
  if (left >= 0) return { text: clock(left), over: false };
  const o = -left;
  const h = Math.floor(o / 3600);
  return { text: `+${h ? `${h}:` : ""}${pad(Math.floor((o % 3600) / 60))}:${pad(o % 60)}`, over: true };
}

const DRIFT: Record<string, number> = { Fajr: 1, Dhuhr: 0, Asr: 0, Maghrib: -1, Isha: -1 };
export const prayerTimesFor = <P extends Prayer>(base: P[], dayOffset: number): P[] =>
  base.map((p) => ({ ...p, timeMin: p.timeMin + (DRIFT[p.name] ?? 0) * dayOffset }));

export const gridRange = (fajrMinutes: number[]): GridRange =>
  ({ start: Math.floor((Math.min(...fajrMinutes) - 60) / 60) * 60, end: 1440 });

/** Percentages of the range. A night session (before range.start) is placed within the 0…range.start night band instead. */
export function placeSession(start: number, minutes: number, range: GridRange) {
  if (start < range.start) {
    const span = range.start || 1;
    return { top: (start / span) * 100, height: (Math.min(minutes, range.start - start) / span) * 100, night: true };
  }
  const span = range.end - range.start;
  return { top: ((start - range.start) / span) * 100, height: (Math.min(minutes, range.end - start) / span) * 100, night: false };
}

/** "Arrange it for me": blockName → areaId. Longest blocks first, each to the area furthest
 *  below its share of the day's focus minutes (share = its points ÷ all points). 0-pt areas get none. */
export function allocateBlocks(blocks: { name: string; startMin: number; endMin: number }[], points: Points): Record<string, string> {
  const total = totalPoints(points);
  if (!total || !blocks.length) return {};
  const len = (b: { startMin: number; endMin: number }) => b.endMin - b.startMin;
  const day = sum(blocks.map(len));
  const left = Object.entries(points).filter(([, p]) => p > 0).map(([area, p]) => ({ area, m: (p / total) * day }));
  const out: Record<string, string> = {};
  for (const b of [...blocks].sort((x, y) => len(y) - len(x) || x.startMin - y.startMin)) {
    const pick = left.reduce((a, c) => (c.m > a.m ? c : a)); // ties keep list order
    out[b.name] = pick.area;
    pick.m -= len(b);
  }
  return out;
}

/** The points a day was planned with: a rebalance applies from its day to Sunday. */
export function pointsOnDay(current: Points, rebalances: RebalanceEvent[], day: number): Points {
  let p = current;
  for (let i = rebalances.length - 1; i >= 0; i--) if (day < rebalances[i].day) p = rebalances[i].before;
  return p;
}

export function applyRebalance(before: Points, after: Points, at: { day: number; minutes: number }) {
  const changed = Object.keys({ ...before, ...after }).some((k) => (before[k] ?? 0) !== (after[k] ?? 0));
  if (totalPoints(after) !== 9 || !changed) return { ok: false };
  const event: RebalanceEvent = { day: at.day, minutes: at.minutes, before: { ...before }, after: { ...after } };
  return { ok: true, event };
}

// ── Fixed-time habits ─────────────────────────────────────────────────────────
/** A habit's daily time inside its block: before-a-prayer habits end at the prayer, others start with the block. */
export function habitWindow(block: { name: string; startMin: number; endMin: number }, minutes: number) {
  const len = Math.min(minutes, block.endMin - block.startMin);
  return block.name.startsWith("before_") ? { start: block.endMin - len, end: block.endMin } : { start: block.startMin, end: block.startMin + len };
}

export function habitStatus(h: { doneToday: boolean; doneLate: boolean }, w: { start: number; end: number }, now: number) {
  if (h.doneToday) return h.doneLate ? "late" : "done";
  return now < w.start ? "upcoming" : now < w.end ? "now" : "missed";
}

export const onTime = (recent: HabitDay[]) =>
  ({ onTime: recent.filter((d) => d === "on").length, of: recent.filter((d) => d !== "miss").length });

/** Three or more late check-offs in the last 7 days: the habit is drifting from its time. */
export const slipping = (recent: HabitDay[]) => recent.slice(-7).filter((d) => d === "late").length >= 3;
