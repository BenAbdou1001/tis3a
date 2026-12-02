// habits.tsx — the habit sheet (streak, this week, a year of history, rest-day rule)
// and the forgiving-streak heatmap engine it draws with.
import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { C, tint, Dialog } from "./ui";
import { useApp } from "./features";
import { NOW, TODAY_IDX, WEEK_DAYS, MONTH_ABBR, weekdayMon, blockByName, habitTime, hm } from "./data";
import { onTime, slipping } from "./model";
import type { Habit } from "./model";

const FONT = "'Poppins',sans-serif";

/** A habit's mark for a weekday: today is the live check-off, earlier days are history, later days are ahead (null). */
// today isn't over: undone today is still open (null), never "missed"
export const dayMark = (h: Habit, di: number) => (di === TODAY_IDX ? (h.doneToday || null) : di < TODAY_IDX ? h.history[di] ?? null : null);

export function WeekDots({ habit }: { habit: Habit }) {
  return (
    <span className="flex gap-[6px]">
      {WEEK_DAYS.map((d, i) => {
        const v = dayMark(habit, i);
        const late = !!v && (i === TODAY_IDX ? habit.doneLate : habit.late[i]);
        const openToday = i === TODAY_IDX && !v;
        return (
          <span key={d} className="flex flex-col items-center gap-[2px]" data-late={late || undefined}>
            {/* done = filled ✓ · done late = filled ✓ with an amber dot (complete, just late) · missed = × · ahead = dashed */}
            <span className="relative size-[18px] rounded-full flex items-center justify-center"
              style={{ background: v ? (late ? tint(habit.color, 60) : habit.color) : "transparent", border: v ? "none" : `2px ${v == null ? "dashed" : "solid"} ${openToday ? habit.color : C.border}` }}>
              {v && <Check aria-hidden className="w-[10px] h-[10px]" style={{ color: C.onFill }} />}
              {v === false && <X aria-hidden className="w-[10px] h-[10px]" style={{ color: C.hint }} />}
              {late && <span aria-hidden className="absolute -top-[2px] -right-[2px] size-[7px] rounded-full" style={{ background: C.warning, boxShadow: `0 0 0 1.5px ${C.card}` }} />}
            </span>
            <span className="text-[10px]" style={{ color: C.hint, fontFamily: FONT }}>{d[0]}<span className="sr-only">{d.slice(1)} {v ? (late ? "done late" : "done") : v === false ? "missed" : openToday ? "today, not done yet" : "ahead"}</span></span>
          </span>
        );
      })}
    </span>
  );
}

export function HabitSheet({ habitId, onClose }: { habitId: string; onClose: () => void }) {
  const { habits } = useApp();
  const h = habits.find((x) => x.id === habitId);
  if (!h) return null;
  // one missed day a week is forgiven; a miss is a past day marked false
  const missed = WEEK_DAYS.slice(0, TODAY_IDX).filter((_, i) => dayMark(h, i) === false).length;
  const w = habitTime(h);
  const ot = onTime(h.recent);
  return (
    <Dialog title={h.name} subtitle={`${blockByName(h.block)?.label ?? ""} · every day ${hm(w.start)}–${hm(w.end)}`} width={720} onClose={onClose}
      icon={<span aria-hidden className="size-[12px] rounded-full" style={{ background: h.color }} />}>
      <div className="flex flex-col gap-[20px]" style={{ fontFamily: FONT }}>
        <div className="flex flex-wrap items-end justify-between gap-[16px]">
          <p className="text-[24px] font-medium" style={{ color: h.color }}>{h.streak} day streak</p>
          <WeekDots habit={h} />
        </div>
        {ot.of > 0 && (
          <div className="flex flex-col gap-[6px]">
            <p className="text-[14px]" style={{ color: C.text }}>On time {ot.onTime} of last {ot.of} days</p>
            {slipping(h.recent) && (
              <p role="note" className="text-[13px] px-[12px] py-[10px] rounded-[10px]" style={{ background: tint(C.warning, 10), color: C.text }}>
                {h.name} keeps slipping from {hm(w.start)}. Keep the time, or move it in Settings.
              </p>
            )}
          </div>
        )}
        <YearHeatmap routine={h} />
        <p className="text-[13px]" style={{ color: C.muted }}>
          <span className="font-medium" style={{ color: missed === 0 ? C.success : C.text }}>{missed === 0 ? "1 rest day available this week" : "Rest day used this week"}</span>
          {" · "}Missing one day a week doesn't break the streak.
        </p>
      </div>
    </Dialog>
  );
}

// ── Yearly heatmap + forgiving-streak engine (Features 12.3 / 12.4) ───────────
// Rolling 365-day window ending on "today" (NOW).
const HEAT_DAYS = 365;
const heatDate = (i: number) => { const d = new Date(NOW.date); d.setDate(d.getDate() - (HEAT_DAYS - 1 - i)); return d; };

// Deterministic per-category completion data (one fetch / page load)
function buildYear(seed: number, recentStreak: number): boolean[] {
  const days = Array<boolean>(HEAT_DAYS).fill(false);
  for (let i = HEAT_DAYS - 1; i > HEAT_DAYS - 1 - recentStreak; i--) if (i >= 0) days[i] = true;
  for (let i = 0; i < HEAT_DAYS - 1 - recentStreak; i++) {
    const v = Math.sin(i * 0.37 + seed * 1.7) * 0.5 + 0.5;
    const w = Math.sin(i * 0.11 + seed * 0.9) * 0.5 + 0.5;
    days[i] = v > 0.3 && w > 0.16;
  }
  return days;
}

type DayState = "done" | "missed" | "forgiven" | "future" | "blank";

// Forgiving streak analysis: one miss per Mon–Sun week is silently forgiven.
function analyzeYear(days: boolean[]) {
  const forgiven = new Set<number>();
  let i = 0;
  while (i < HEAT_DAYS) {
    const wd = weekdayMon(heatDate(i));
    const start = i - wd;
    const idxs: number[] = [];
    for (let k = 0; k < 7; k++) { const j = start + k; if (j >= 0 && j < HEAT_DAYS) idxs.push(j); }
    const misses = idxs.filter((j) => !days[j]);
    if (misses.length === 1) forgiven.add(misses[0]); // single miss → rest day
    i = start + 7;
  }
  const covered = (j: number) => days[j] || forgiven.has(j);
  const runAt = (j: number) => { if (!covered(j)) return 0; let r = 0; for (let k = j; k >= 0 && covered(k); k--) r++; return r; };
  let best = 0; for (let j = 0; j < HEAT_DAYS; j++) best = Math.max(best, runAt(j));
  const currentStreak = runAt(HEAT_DAYS - 1);
  const totalDone = days.filter(Boolean).length;
  const completion = Math.round((totalDone / HEAT_DAYS) * 100);

  // Current week rest-day budget
  const tw = weekdayMon(heatDate(HEAT_DAYS - 1));
  const weekIdxs: number[] = [];
  for (let k = 0; k <= tw; k++) weekIdxs.push(HEAT_DAYS - 1 - (tw - k));
  const weekMisses = weekIdxs.filter((j) => !days[j]).length;

  return { forgiven, covered, runAt, best, currentStreak, totalDone, completion, weekMisses };
}

const rampPct = [0, 23, 45, 69, 100]; // levels 1–4 (4 = solid)
function rampColor(level: number, color: string) {
  if (level >= 4) return color;
  if (level >= 1) return tint(color, rampPct[level]);
  return C.border;
}
function rampLevel(run: number) { return run >= 21 ? 4 : run >= 14 ? 3 : run >= 7 ? 2 : run >= 1 ? 1 : 0; }

export function YearHeatmap({ routine }: { routine: Habit }) {
  const [hover, setHover] = useState<{ x: number; y: number; date: string; status: string } | null>(null);
  const days = useMemo(() => buildYear(routine.seed, routine.streak), [routine.seed, routine.streak]);
  const a = useMemo(() => analyzeYear(days), [days]);

  const COLS = 53, CELL = 14, GAP = 3;
  const tw = weekdayMon(heatDate(HEAT_DAYS - 1));
  const lastCol = COLS - 1;
  const idxAt = (col: number, row: number) => {
    const offset = (lastCol - col) * 7 + (tw - row);
    return { dayIndex: HEAT_DAYS - 1 - offset, future: offset < 0 };
  };
  const fmt = (d: Date) => `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()]}, ${MONTH_ABBR[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`;

  const stateOf = (j: number): DayState => {
    if (j < 0 || j >= HEAT_DAYS) return "blank";
    if (a.forgiven.has(j)) return "forgiven";
    return days[j] ? "done" : "missed";
  };
  const cellBg = (j: number, st: DayState) =>
    st === "forgiven" ? `${tint(routine.color, 30)}`
    : st === "done" ? rampColor(rampLevel(a.runAt(j)), routine.color)
    : st === "missed" ? C.border
    : "transparent";

  return (
    <div>
      {/* Scrollable grid */}
      <div className="overflow-x-auto pb-[4px]">
        <div style={{ minWidth: COLS * (CELL + GAP) + 30 }}>
          {/* Month labels */}
          <div className="flex" style={{ marginLeft: 30, gap: GAP, marginBottom: 4 }}>
            {Array.from({ length: COLS }).map((_, col) => {
              const top = idxAt(col, 0);
              const prevTop = idxAt(col - 1, 0);
              const showMonth = top.dayIndex >= 0 && (col === 0 || prevTop.dayIndex < 0 || heatDate(top.dayIndex).getMonth() !== heatDate(Math.max(0, prevTop.dayIndex)).getMonth());
              return (
                <div key={col} style={{ width: CELL }} className="shrink-0 text-left">
                  {showMonth && top.dayIndex >= 0 && (
                    <span className="font-['Poppins',sans-serif] text-[10px] whitespace-nowrap" style={{ color: C.hint }}>{MONTH_ABBR[heatDate(top.dayIndex).getMonth()]}</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex">
            {/* Day labels */}
            <div className="flex flex-col shrink-0" style={{ gap: GAP, width: 30 }}>
              {["Mon", "", "Wed", "", "Fri", "", ""].map((d, r) => (
                <span key={r} className="font-['Poppins',sans-serif] text-[10px]" style={{ height: CELL, lineHeight: `${CELL}px`, color: C.hint }}>{d}</span>
              ))}
            </div>
            {/* Cells */}
            <div className="flex" style={{ gap: GAP }}>
              {Array.from({ length: COLS }).map((_, col) => (
                <div key={col} className="flex flex-col" style={{ gap: GAP }}>
                  {Array.from({ length: 7 }).map((_, row) => {
                    const { dayIndex, future } = idxAt(col, row);
                    const st: DayState = future ? "future" : stateOf(dayIndex);
                    if (st === "blank") return <div key={row} style={{ width: CELL, height: CELL }} />;
                    if (st === "future") return <div key={row} className="rounded-[3px]" style={{ width: CELL, height: CELL, background: "transparent" }} />;
                    const statusText = st === "done" ? `${routine.name} done` : st === "forgiven" ? "Rest day" : "Not completed";
                    return (
                      <div
                        key={row}
                        className="rounded-[3px] cursor-pointer"
                        style={{ width: CELL, height: CELL, background: cellBg(dayIndex, st) }}
                        onMouseEnter={(e) => {
                          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                          setHover({ x: r.right + 8, y: r.top, date: fmt(heatDate(dayIndex)), status: statusText });
                        }}
                        onMouseLeave={() => setHover(null)}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend (12.3) */}
      <div className="flex items-center gap-[8px] mt-[12px]">
        <span className="font-['Poppins',sans-serif] text-[11px]" style={{ color: C.hint }}>Less</span>
        {[0, 1, 2, 3, 4].map((lvl) => (
          <div key={lvl} className="rounded-[3px]" style={{ width: CELL, height: CELL, background: rampColor(lvl, routine.color) }} />
        ))}
        <span className="font-['Poppins',sans-serif] text-[11px]" style={{ color: C.hint }}>More</span>
        <span className="font-['Poppins',sans-serif] text-[11px] ml-[8px]" style={{ color: C.hint }}>— Each cell = 1 day</span>
        <div className="flex items-center gap-[4px] ml-[16px]">
          <div className="rounded-[3px]" style={{ width: CELL, height: CELL, background: `${tint(routine.color, 30)}` }} />
          <span className="font-['Poppins',sans-serif] text-[11px]" style={{ color: C.hint }}>Forgiven rest day</span>
        </div>
      </div>

      {hover && (
        <div className="fixed z-[150] rounded-[10px] px-[12px] py-[8px] pointer-events-none" style={{ left: hover.x, top: hover.y, background: C.text, boxShadow: "0 8px 24px rgba(0,0,0,0.25)" }}>
          <p className="font-['Poppins',sans-serif] text-[11px]" style={{ color: C.bg }}>{hover.date}</p>
          <p className="font-['Poppins',sans-serif] text-[12px] font-medium mt-[1px]" style={{ color: C.bg }}>{hover.status}</p>
        </div>
      )}
    </div>
  );
}
