// data.ts — the prototype's single source of truth.
// "Now", prayer times, the day's blocks, categories, this week's plan and the
// session log live here; every figure on screen is derived from them. If a
// number appears in a component as a literal, it's a bug.
//
// Vocabulary (Focus Point spec v1.5 §09):
//   session = one logged record with its real start and length in minutes
// Counts only ever count sessions; progress against the plan is in hours.
// Sessions, points, goal and habits are app state (features.tsx) seeded from here.

import { CAT_COLORS, SWATCHES } from "./ui";
import type { BlockType } from "./ui";
import type { Session, Goal, Points, Habit } from "./model";
import { habitWindow } from "./model";

// ── Now (simulated) ───────────────────────────────────────────────────────────
// ?now=HH:MM moves the simulated clock within the day (prototype deep link for time-dependent states)
const nowParam = typeof location === "undefined" ? null : /^(\d{1,2}):(\d{2})$/.exec(new URLSearchParams(location.search).get("now") ?? "");
/** ?scenario= seeds a deterministic day for checking states: empty (nothing logged or done today) · complete (every habit done). */
const scenarioParam = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("scenario");
export const SCENARIO: "empty" | "complete" | null = scenarioParam === "empty" || scenarioParam === "complete" ? scenarioParam : null;
// ?day=mon…sun moves the simulated date within the same week (e.g. to check Sunday's wrap-up)
const dayParam = typeof location === "undefined" ? -1 : ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(new URLSearchParams(location.search).get("day") ?? "");
export const NOW = { date: new Date(2025, 5, 30 + (dayParam >= 0 ? dayParam : 1)), minutes: nowParam ? Number(nowParam[1]) * 60 + Number(nowParam[2]) : 14 * 60 + 20 }; // Tue 1 Jul 2025, 14:20

export const LOCATION = {
  city: "Algiers, Algeria", lat: "36.7538° N", lon: "3.0588° E", tz: "Africa/Algiers", method: "ISNA",
};

const pad = (n: number) => String(n).padStart(2, "0");
export const hm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export const NOW_TIME = hm(NOW.minutes);

// ── Dates ─────────────────────────────────────────────────────────────────────
export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MONTH_ABBR = MONTH_LONG.map((m) => m.slice(0, 3));

export const weekdayMon = (d: Date) => (d.getDay() + 6) % 7; // Mon=0 … Sun=6
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export const fmt = {
  long: (d: Date) => `${DAY_LONG[d.getDay()]}, ${d.getDate()} ${MONTH_LONG[d.getMonth()]} ${d.getFullYear()}`, // Tuesday, 1 July 2025
  dayMonthLong: (d: Date) => `${DAY_LONG[d.getDay()]}, ${d.getDate()} ${MONTH_LONG[d.getMonth()]}`,          // Tuesday, 1 July
  short: (d: Date) => `${DAY_LONG[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTH_ABBR[d.getMonth()]}`,     // Tue, 1 Jul
  dayMonth: (d: Date) => `${d.getDate()} ${MONTH_ABBR[d.getMonth()]}`,                                       // 1 Jul
};

function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 3 - ((t.getUTCDay() + 6) % 7)); // Thursday of this week
  const jan4 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((t.getTime() - jan4.getTime()) / 86400000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
}

export const TODAY_IDX = weekdayMon(NOW.date);
export const WEEK_DATES = WEEK_DAYS.map((_, i) => addDays(NOW.date, i - TODAY_IDX));
export const WEEK_NUMBER = isoWeek(NOW.date);
const range = (a: Date, b: Date) => `${fmt.dayMonth(a)} – ${fmt.dayMonth(b)}`;
export const WEEK_LABEL = range(WEEK_DATES[0], WEEK_DATES[6]);                                   // 30 Jun – 6 Jul
export const NEXT_WEEK_LABEL = range(addDays(WEEK_DATES[0], 7), addDays(WEEK_DATES[6], 7));      // 7 Jul – 13 Jul

// ── Prayer times (simulated — not a real calculation for Algiers) ─────────────
export const PRAYERS = [
  { name: "Fajr",    timeMin: 285 },
  { name: "Dhuhr",   timeMin: 772 },
  { name: "Asr",     timeMin: 990 },
  { name: "Maghrib", timeMin: 1211 },
  { name: "Isha",    timeMin: 1338 },
].map((p) => ({ ...p, time: hm(p.timeMin) }));

// ── Categories ────────────────────────────────────────────────────────────────
export interface SubCat { id: string; name: string; color: string }
export interface Category {
  id: string;
  name: string;
  type: "dynamic" | "routine";
  color: string;
  points?: number;   // this week's focus points (dynamic only; total 9)
  block?: string;    // anchor block (routine only)
  subs: SubCat[];
}

export const CATEGORIES: Category[] = [
  { id: "bakeit",  name: "Bakeit",       type: "dynamic", color: CAT_COLORS.bakeit,  points: 4, subs: [
    { id: "bakeit-onb",   name: "Onboarding", color: CAT_COLORS.bakeit },
    { id: "bakeit-timer", name: "Live timer", color: CAT_COLORS.bakeit },
    { id: "bakeit-mkt",   name: "Marketing",  color: CAT_COLORS.bakeit },
  ]},
  { id: "work",    name: "Work",         type: "dynamic", color: CAT_COLORS.work,    points: 3, subs: [] },
  { id: "content", name: "Content",      type: "dynamic", color: CAT_COLORS.content, points: 2, subs: [
    { id: "content-newsletter", name: "Newsletter", color: CAT_COLORS.content },
    { id: "content-twitter",    name: "Twitter",    color: CAT_COLORS.content },
  ]},
  { id: "orgs",    name: "Org Projects", type: "dynamic", color: CAT_COLORS.orgs,    points: 0, subs: [] },
  { id: "quran",   name: "Quran",        type: "routine", color: CAT_COLORS.learning, block: "before_fajr", subs: [] },
  { id: "sport",   name: "Sport",        type: "routine", color: CAT_COLORS.sport,    block: "before_asr",  subs: [] },
  { id: "reading", name: "Reading",      type: "routine", color: CAT_COLORS.reading,  block: "after_isha",  subs: [] },
];

/** New area with the first unused swatch color. */
// ponytail: mutates seed list — backend owns areas
export function addArea(name: string): Category {
  const used = new Set(CATEGORIES.map((c) => c.color));
  const color = (SWATCHES.find((sw) => !used.has(sw.hex)) ?? SWATCHES[CATEGORIES.length % SWATCHES.length]).hex;
  const c: Category = { id: `area-${CATEGORIES.length + 1}`, name, type: "dynamic", color, points: 0, subs: [] };
  CATEGORIES.push(c);
  return c;
}

/** Rename / recolor an area or change its sub-categories. */
// ponytail: mutates seed list — backend owns areas
export function updateArea(id: string, patch: Partial<Pick<Category, "name" | "color" | "subs">>) {
  const c = CATEGORIES.find((x) => x.id === id);
  if (c) Object.assign(c, patch);
}

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);
export const dynamicCats = () => CATEGORIES.filter((c) => c.type === "dynamic");

// ── Today's prayer blocks ─────────────────────────────────────────────────────
export interface PrayerBlock {
  name: string; label: string;
  start: string; end: string; startMin: number; endMin: number; durationMin: number;
  type: BlockType;             // seed Focus/Rest; which area a focus block gets comes from the points (usePlan)
}
const block = (name: string, label: string, startMin: number, endMin: number, type: BlockType): PrayerBlock =>
  ({ name, label, start: hm(startMin), end: hm(endMin), startMin, endMin, durationMin: endMin - startMin, type });
export const TODAY_BLOCKS: PrayerBlock[] = [
  block("before_fajr",    "Before Fajr",    0,    285,  "skip"),
  block("after_fajr",     "After Fajr",     315,  712,  "dynamic"),
  block("before_dhuhr",   "Before Dhuhr",   712,  772,  "dynamic"),
  block("after_dhuhr",    "After Dhuhr",    802,  930,  "dynamic"),
  block("before_asr",     "Before Asr",     930,  990,  "skip"),
  block("after_asr",      "After Asr",      1020, 1151, "dynamic"),
  block("before_maghrib", "Before Maghrib", 1151, 1211, "skip"),
  block("after_maghrib",  "After Maghrib",  1241, 1299, "dynamic"),
  block("before_isha",    "Before Isha",    1299, 1338, "dynamic"),
  block("after_isha",     "After Isha",     1368, 1439, "skip"),
];
export const blockByName = (name: string) => TODAY_BLOCKS.find((b) => b.name === name);

const IN_BLOCK = TODAY_BLOCKS.find((b) => b.startMin <= NOW.minutes && NOW.minutes < b.endMin);
/** The prayer whose time it is: NOW sits in the gap between its adhan and the next block. */
export const PRAYER_NOW = IN_BLOCK ? null : [...PRAYERS].reverse().find((p) => p.timeMin <= NOW.minutes) ?? null;
/** The block NOW is in — during a prayer, the block that starts after it. */
export const CURRENT_BLOCK = IN_BLOCK ?? TODAY_BLOCKS.find((b) => b.startMin > NOW.minutes) ?? TODAY_BLOCKS[TODAY_BLOCKS.length - 1];
export const NEXT_PRAYER = PRAYERS.find((p) => p.timeMin > NOW.minutes) ?? PRAYERS[0];
const untilNext = (NEXT_PRAYER.timeMin - NOW.minutes + 1440) % 1440;
export const TIME_TO_NEXT = `${Math.floor(untilNext / 60)}h ${untilNext % 60}m`.replace(/^0h /, ""); // "2h 10m"

// ── This week's plan ──────────────────────────────────────────────────────────
export const GOAL = "Ship the rebalance flow and clean the onboarding empty state for Bakeit";
/** Weekly focus target, split across categories by points (9 pts = 100%). */
export const WEEKLY_TARGET_HOURS = 19;
export { plannedHours } from "./model";

// ── Seed sessions (this week; days after today are empty by definition) ────
// Real start minutes and lengths. Mon 6h (5 sessions), Tue 5h (4 sessions).
const ses = (id: number, day: number, block: string, start: number, minutes: number, area: string, sub?: string, taskId?: number): Session =>
  ({ id, day, block, start, minutes, area, sub, taskId });
export const SEED_SESSIONS: Session[] = [
  ses(1, 0, "after_fajr",   330,  90, "bakeit",  "bakeit-onb"),
  ses(2, 0, "after_fajr",   450,  60, "bakeit",  "bakeit-timer"),
  ses(3, 0, "before_dhuhr", 712,  60, "content", "content-newsletter"),
  ses(4, 0, "after_dhuhr",  810,  60, "bakeit",  "bakeit-mkt"),
  ses(5, 0, "after_asr",    1030, 90, "work"),
  ses(6, 1, "after_fajr",   320, 120, "bakeit",  "bakeit-onb",   1),
  ses(7, 1, "after_fajr",   480,  90, "bakeit",  "bakeit-timer", 2),
  ses(8, 1, "before_dhuhr", 712,  60, "content", "content-twitter", 7),
  ses(9, 1, "after_dhuhr",  815,  30, "bakeit",  "bakeit-timer", 2),
];

export const SEED_GOAL: Goal = { text: GOAL, taskIds: [1, 2, 10] };
export const SEED_POINTS: Points = Object.fromEntries(dynamicCats().map((c) => [c.id, c.points ?? 0]));

// Habits keep a fixed daily time (block + length). history: this week true=done, false=missed, null=ahead
// (today comes from doneToday). recent: past days oldest → yesterday, "late" = done after its time.
const ON = "on" as const, LATE = "late" as const, MISS = "miss" as const;
export const SEED_HABITS: Habit[] = [
  { id: "quran",   name: "Quran",   color: CAT_COLORS.learning, block: "after_fajr",  minutes: 30, streak: 12, best: 41, consistency: 89, seed: 1,
    history: [true, null, null, null, null, null, null], late: [false, false, false, false, false, false, false],
    recent: [ON, ON, LATE, ON, ON, ON, ON, LATE, ON, ON, ON],
    lastWeek: [true, true, true, true, true, true, true], doneToday: true, doneLate: false },
  { id: "sport",   name: "Sport",   color: CAT_COLORS.sport,    block: "before_asr",  minutes: 60, streak: 4,  best: 24, consistency: 74, seed: 2,
    history: [true, null, null, null, null, null, null], late: [true, false, false, false, false, false, false],
    recent: [ON, MISS, ON, ON, LATE, ON, MISS, LATE, ON, LATE, LATE],
    lastWeek: [true, false, true, true, true, true, true], doneToday: false, doneLate: false },
  { id: "reading", name: "Reading", color: CAT_COLORS.reading,  block: "after_isha",  minutes: 30, streak: 21, best: 21, consistency: 82, seed: 3,
    history: [true, null, null, null, null, null, null], late: [false, false, false, false, false, false, false],
    recent: [ON, ON, ON, ON, ON, ON, ON, ON, ON, ON, ON],
    lastWeek: [true, true, true, true, true, true, true], doneToday: false, doneLate: false },
];
/** A habit's fixed time today. */
export const habitTime = (h: { block: string; minutes: number }) => {
  const b = blockByName(h.block) ?? TODAY_BLOCKS[0];
  return habitWindow(b, h.minutes);
};

export const fmtHours = (min: number) => `${+(min / 60).toFixed(1)}h`; // 300 → "5h", 330 → "5.5h"
