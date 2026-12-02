// week.tsx — the weekly workspace: hours against the target, one weekly plan
// (goal → areas → tasks) and the time log. Patterns and habit history live on Insights.
// Presentation only: every figure comes from app state; only the current week is stored.
import { useEffect, useState } from "react";
import { RotateCcw, ArrowRight, Plus, Trash2, ChevronLeft, ChevronRight, ChevronDown, Pencil } from "lucide-react";
import { C, MONO, CARD, PAGE, CardTitle, tint, Badge, Dialog, CheckToggle, PrimaryBtn, OutlineBtn, GhostBtn, IconButton, Segmented } from "./ui";
import type { Page } from "./ui";
import { useApp, useWeekStats, usePlan } from "./features";
import { NOW, PRAYERS, TODAY_BLOCKS, TODAY_IDX, WEEK_DAYS, WEEK_DATES, WEEK_NUMBER, WEEKLY_TARGET_HOURS, addDays, fmt, fmtHours, hm, categoryById, dynamicCats, blockByName } from "./data";
import { areaMinutes, plannedHours, taskState, goalProgress, prayerTimesFor, gridRange, placeSession } from "./model";
import type { Session, Task } from "./model";
import type { Category } from "./data";
import { LogSessionDialog, goalCopy } from "./today";

const FONT = "'Poppins',sans-serif";
type View = "previous" | "current" | "upcoming";
const weekLabel = (offset: number) => `${fmt.dayMonth(addDays(WEEK_DATES[0], offset * 7))} – ${fmt.dayMonth(addDays(WEEK_DATES[6], offset * 7))}`;

/** Narrow screens get one day at a time in the time log. */
function useNarrow() {
  const q = "(max-width: 639px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return narrow;
}

// ── Header + summary ─────────────────────────────────────────────────────────
function WeekHeader({ offset, setOffset }: { offset: number; setOffset: (n: number) => void }) {
  return (
    <header className="flex flex-col gap-[8px]" style={{ fontFamily: FONT }}>
      <h1 className="font-medium text-[28px] leading-[36px]" style={{ color: C.text }}>Week</h1>
      <div className="flex flex-wrap items-center gap-[8px]">
        <IconButton label="Previous week" variant="outline" size={36} color={C.text} disabled={offset <= -1} onClick={() => setOffset(offset - 1)} style={{ borderRadius: 999 }}>
          <ChevronLeft className="w-[16px] h-[16px]" />
        </IconButton>
        <span className="text-[14px] font-medium min-w-[180px] text-center" style={{ color: C.text }}>Week {WEEK_NUMBER + offset} · {weekLabel(offset)}</span>
        <IconButton label="Next week" variant="outline" size={36} color={C.text} disabled={offset >= 1} onClick={() => setOffset(offset + 1)} style={{ borderRadius: 999 }}>
          <ChevronRight className="w-[16px] h-[16px]" />
        </IconButton>
        {offset !== 0 && <OutlineBtn sm onClick={() => setOffset(0)}>This week</OutlineBtn>}
      </div>
    </header>
  );
}

function WeekSummary() {
  const { sessions, weekMin, targetPct } = useWeekStats();
  const soFar = TODAY_IDX + 1;
  const active = new Set(sessions.filter((s) => s.day <= TODAY_IDX).map((s) => s.day)).size;
  const ahead = 6 - TODAY_IDX;
  const detail = `${sessions.length} sessions · active ${active} of ${soFar} ${soFar === 1 ? "day" : "days"} so far${ahead > 0 ? ` · ${ahead} ${ahead === 1 ? "day" : "days"} ahead` : ""}`;
  return (
    <section data-week-summary className={CARD} style={{ fontFamily: FONT }} title={detail}>
      <p className="text-[36px] leading-[44px] font-medium" style={{ color: C.text }}>{fmtHours(weekMin)} <span className="text-[16px] font-normal" style={{ color: C.muted }}>/ {WEEKLY_TARGET_HOURS}h focus target</span></p>
      <span aria-hidden className="block h-[8px] rounded-full overflow-hidden mt-[12px]" style={{ background: C.bg }}>
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, targetPct)}%`, background: C.dynamic }} />
      </span>
      <span className="sr-only">{detail}</span>
    </section>
  );
}

// ── Time log ──────────────────────────────────────────────────────────────────
const HOUR_PX = 28;
const NIGHT_PX = 36;

function TimeGrid() {
  const { sessions, blockTypes, scheduleMode } = useApp();
  const plan = usePlan();
  const narrow = useNarrow();
  const [day, setDay] = useState(String(TODAY_IDX));
  const [logging, setLogging] = useState<number | null>(null); // the day the log dialog opens on
  const [detail, setDetail] = useState<Session | null>(null);
  const [open, setOpen] = useState(false);
  const prayersByDay = WEEK_DAYS.map((_, i) => prayerTimesFor(PRAYERS, i - TODAY_IDX));
  // one shared range for the displayed week: an hour before the earliest Fajr, to midnight
  const range = gridRange(prayersByDay.map((ps) => ps.find((p) => p.name === "Fajr")!.timeMin));
  const span = range.end - range.start;
  const bodyPx = (span / 60) * HOUR_PX;
  const placed = sessions.map((s) => ({ s, p: placeSession(s.start, s.minutes, range) }));
  const hasNight = placed.some((x) => x.p.night);
  const hours: number[] = [];
  for (let m = range.start; m < range.end; m += 120) hours.push(m);
  const days = narrow ? [Number(day)] : WEEK_DAYS.map((_, i) => i);
  const cols = `44px repeat(${days.length}, minmax(0,1fr))`;
  const focusBlocks = TODAY_BLOCKS.filter((b) => (blockTypes[b.name] ?? b.type) === "dynamic");

  const sessionBtn = ({ s, p }: (typeof placed)[number]) => {
    const c = categoryById(s.area);
    const px = (s.minutes / 60) * HOUR_PX;
    return (
      <SessionBlock key={s.id} s={s} c={c} top={p.top} height={p.height} px={p.night ? 0 : px} onOpen={() => setDetail(s)} />
    );
  };

  return (
    <section className={CARD} style={{ fontFamily: FONT }}>
      {/* collapsed: drop the title's bottom margin so the card closes tight */}
      <div className={open ? undefined : "-mb-[16px]"}>
      <CardTitle title="Time log"
        action={<span className="flex gap-[8px]">
          <OutlineBtn sm onClick={() => setLogging(narrow ? Number(day) : TODAY_IDX)}><Plus aria-hidden className="w-[14px] h-[14px]" />Log session</OutlineBtn>
          <button type="button" data-timelog-toggle aria-expanded={open} onClick={() => setOpen((v) => !v)}
            className="h-[36px] px-[12px] flex items-center gap-[6px] rounded-[10px] text-[13px] font-medium hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ color: C.muted }}>
            {open ? "Hide" : "Show"}{open ? <ChevronDown aria-hidden className="w-[14px] h-[14px]" /> : <ChevronRight aria-hidden className="w-[14px] h-[14px]" />}
          </button>
        </span>} />
      </div>
      {open && <>
      <div data-legend className="flex flex-wrap gap-x-[16px] gap-y-[6px] mb-[12px] text-[12px]" style={{ color: C.muted }}>
        <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[14px] h-[10px] rounded-[3px]" style={{ background: C.dynamic }} />Logged session</span>
        <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[14px] h-[10px] rounded-[3px]" style={{ background: `repeating-linear-gradient(135deg, ${tint(C.dynamic, 22)} 0 3px, transparent 3px 6px)`, boxShadow: `inset 0 0 0 1px ${tint(C.dynamic, 30)}` }} />{scheduleMode === "auto" ? "Focus block (planned area colour)" : "Focus block (planned)"}</span>
        <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[14px] h-[2px]" style={{ background: tint(C.text, 40) }} />Prayer</span>
      </div>
      {narrow && (
        <div className="mb-[12px]"><Segmented small label="Day" value={day} onChange={setDay} options={WEEK_DAYS.map((d, i) => [String(i), d] as const)} /></div>
      )}
      <div role="table" aria-label="This week's sessions by time of day">
        <div role="row" className="grid" style={{ gridTemplateColumns: cols }}>
          <span aria-hidden />
          {days.map((i) => (
            <span key={i} role="columnheader" className="text-center text-[12px] pb-[6px] font-medium" style={{ color: i === TODAY_IDX ? C.primaryDark : C.muted }}>
              {i <= TODAY_IDX ? (
                // a day that has happened: its header logs a session on that day
                <button type="button" onClick={() => setLogging(i)} title="Log a session on this day"
                  className="px-[6px] py-[2px] rounded-[6px] text-[12px] font-medium hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
                  {WEEK_DAYS[i]} {fmt.dayMonth(WEEK_DATES[i])}{i === TODAY_IDX ? " · today" : ""}
                  <span className="sr-only">: log a session</span>
                </button>
              ) : <>{WEEK_DAYS[i]} {fmt.dayMonth(WEEK_DATES[i])}</>}
            </span>
          ))}
        </div>
        <div role="row" className="grid" style={{ gridTemplateColumns: cols }}>
          <div aria-hidden className="relative" style={{ height: bodyPx + (hasNight ? NIGHT_PX : 0) }}>
            {hasNight && <span className="absolute left-0 text-[10px]" style={{ top: 2, color: C.hint }}>Night</span>}
            {hours.map((m) => (
              <span key={m} data-hour className="absolute left-0 text-[10px] -translate-y-1/2" style={{ top: (hasNight ? NIGHT_PX : 0) + ((m - range.start) / 60) * HOUR_PX, color: C.hint, fontFamily: MONO }}>{hm(m)}</span>
            ))}
          </div>
          {days.map((i) => {
            const mine = placed.filter((x) => x.s.day === i);
            const dayPlan = plan(i);
            const empty = mine.length === 0 ? (i > TODAY_IDX ? "ahead" : "nothing logged") : null;
            return (
              <div key={i} role="cell" aria-label={`${WEEK_DAYS[i]}: ${mine.length} sessions`} className="flex flex-col min-w-0" style={{ borderLeft: `1px solid ${C.border}`, background: i === TODAY_IDX ? tint(C.primary, 4) : undefined }}>
                {hasNight && (
                  <div data-night className="relative shrink-0" style={{ height: NIGHT_PX, background: tint(C.hint, 10), borderBottom: `1px dashed ${C.borderStrong}` }}>
                    {mine.filter((x) => x.p.night).map(sessionBtn)}
                  </div>
                )}
                <div className="relative" style={{ height: bodyPx }}>
                  {hours.map((m) => <span key={m} aria-hidden className="absolute inset-x-0 h-px" style={{ top: ((m - range.start) / 60) * HOUR_PX, background: tint(C.border, 60) }} />)}
                  {focusBlocks.map((b) => {
                    // the same plan Today follows, with the points that day was planned with
                    const area = dayPlan[b.name] ? categoryById(dayPlan[b.name]) : undefined;
                    const col = area?.color ?? C.dynamic;
                    return (
                      <span key={b.name} data-focus-band={area?.id ?? ""} className="absolute inset-x-[2px] rounded-[4px] overflow-hidden"
                        style={{ top: `${((Math.max(b.startMin, range.start) - range.start) / span) * 100}%`, height: `${((b.endMin - Math.max(b.startMin, range.start)) / span) * 100}%`,
                          background: `repeating-linear-gradient(135deg, ${tint(col, area ? 18 : 9)} 0 4px, transparent 4px 8px)`, boxShadow: area ? `inset 2px 0 0 ${tint(col, 55)}` : undefined }}>
                        {/* name the plan where it still applies: blocks that haven't started yet */}
                        {area && (i > TODAY_IDX || (i === TODAY_IDX && b.startMin >= NOW.minutes))
                          ? <span className="block px-[5px] pt-[1px] text-[10px] font-medium leading-[13px] truncate" style={{ color: C.text }}>{area.name}</span>
                          : area && <span className="sr-only">{b.label}: {area.name}</span>}
                      </span>
                    );
                  })}
                  {prayersByDay[i].map((p) => (
                    <span key={p.name} data-prayer title={`${p.name} ${hm(p.timeMin)}`} className="absolute inset-x-0 h-[1px] z-[1]"
                      style={{ top: `${((p.timeMin - range.start) / span) * 100}%`, background: tint(C.text, 35) }}>
                      <span aria-hidden className="absolute left-0 -top-[2px] size-[5px] rounded-full" style={{ background: tint(C.text, 55) }} />
                    </span>
                  ))}
                  {empty && <span className="absolute inset-x-0 top-[8px] text-center text-[11px]" style={{ color: C.hint }}>{empty}</span>}
                  {mine.filter((x) => !x.p.night).map(sessionBtn)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </>}
      {logging != null && <LogSessionDialog day={logging} onClose={() => setLogging(null)} />}
      {detail && <SessionDialog s={detail} onClose={() => setDetail(null)} />}
    </section>
  );
}

/** A logged session: labelled only when it's tall enough to read (area ≥18px, + task ≥36px). */
function SessionBlock({ s, c, top, height, px, onOpen }: { s: Session; c?: Category; top: number; height: number; px: number; onOpen: () => void }) {
  const { tasks } = useApp();
  const task = tasks.find((t) => t.id === s.taskId);
  return (
    <button type="button" aria-label={`${c?.name ?? s.area} · ${hm(s.start)} · ${s.minutes}m`} title={`${c?.name ?? s.area}${task ? ` · ${task.title}` : ""} · ${hm(s.start)}–${hm(s.start + s.minutes)}`}
      onClick={onOpen}
      className="absolute left-[3px] right-[3px] z-[2] rounded-[5px] overflow-hidden text-left px-[5px] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1"
      style={{ top: `${top}%`, height: `max(${height}%, 4px)`, background: c?.color ?? C.primary, color: C.onFill }}>
      {px >= 18 && <span className="block text-[11px] font-medium leading-[14px] pt-[2px] truncate">{c?.name}</span>}
      {px >= 36 && task && <span className="block text-[10px] leading-[13px] truncate opacity-90">{task.title}</span>}
    </button>
  );
}

export function SessionDialog({ s, onClose }: { s: Session; onClose: () => void }) {
  const { tasks, removeSession, addSession, showToast } = useApp();
  const c = categoryById(s.area);
  const task = tasks.find((t) => t.id === s.taskId);
  const del = () => {
    removeSession(s.id);
    const { id: _, ...rest } = s;
    showToast("Session deleted", { label: "Undo", run: () => addSession(rest) });
    onClose();
  };
  return (
    <Dialog title={`${c?.name ?? s.area} · ${hm(s.start)}–${hm(s.start + s.minutes)}`} subtitle={`${WEEK_DAYS[s.day]} ${fmt.dayMonth(WEEK_DATES[s.day])}`} width={440} onClose={onClose}
      icon={<span aria-hidden className="size-[12px] rounded-full" style={{ background: c?.color }} />}
      foot={<><GhostBtn sm danger onClick={del}><Trash2 aria-hidden className="w-[13px] h-[13px]" />Delete session</GhostBtn><span className="ml-auto"><OutlineBtn sm onClick={onClose}>Close</OutlineBtn></span></>}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-[16px] gap-y-[8px] text-[13px]" style={{ fontFamily: FONT }}>
        <dt style={{ color: C.hint }}>Length</dt><dd style={{ color: C.text }}>{s.minutes}m</dd>
        <dt style={{ color: C.hint }}>Block</dt><dd style={{ color: C.text }}>{blockByName(s.block)?.label ?? "—"}</dd>
        <dt style={{ color: C.hint }}>Task</dt><dd style={{ color: C.text }}>{task?.title ?? "—"}</dd>
      </dl>
    </Dialog>
  );
}


// ── Weekly plan: goal → areas → tasks ────────────────────────────────────────
function TaskRow({ t }: { t: Task }) {
  const { goal, sessions, points, updateTask, openModal } = useApp();
  const st = taskState(t, sessions, points);
  const c = categoryById(t.area);
  return (
    <li className="flex items-center gap-[12px] min-h-[44px]">
      <CheckToggle size={20} checked={t.done} onChange={(done) => updateTask(t.id, { done })} label={`Mark "${t.title}" done`} color={c?.color} />
      <button type="button" onClick={() => openModal({ type: "task", mode: "edit", initial: t })}
        className="flex-1 min-w-0 min-h-[40px] flex flex-wrap items-center gap-x-[8px] gap-y-[2px] px-[8px] rounded-[8px] text-left hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
        <span className="text-[14px] min-w-0" style={{ color: t.done ? C.hint : C.text, textDecoration: t.done ? "line-through" : undefined }}>{t.title}</span>
        {goal.taskIds.includes(t.id) && <Badge label="Goal" color={C.primaryDark} bg={C.primaryLight} />}
        {st === "in_progress" && <Badge label="Worked on" color={C.dynamic} bg={C.dynamicLight} />}
        {st === "parked" && <Badge label="Parked" color={C.warning} bg={tint(C.warning, 9)} />}
      </button>
    </li>
  );
}

function AreaBlock({ c }: { c: Category }) {
  const { points, tasks, sessions, goal, openModal } = useApp();
  const pts = points[c.id] ?? 0;
  const done = +(areaMinutes(sessions, c.id) / 60).toFixed(1);
  const planned = plannedHours(pts);
  const mine = tasks.filter((t) => t.area === c.id);
  const planned_ = mine.filter((t) => t.thisWeek);
  const other = mine.filter((t) => !t.thisWeek);
  // open by default only where the week's goal still needs work
  const [open, setOpen] = useState(() => planned_.some((t) => !t.done && goal.taskIds.includes(t.id)));
  const [showOther, setShowOther] = useState(false);
  return (
    <li data-area={c.id} className="py-[12px]" style={{ borderTop: `1px solid ${C.border}` }}>
      <div className="flex flex-wrap items-center gap-x-[10px] gap-y-[4px]">
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}
          className="flex-1 min-w-0 min-h-[40px] -ml-[8px] px-[8px] flex items-center gap-[10px] rounded-[8px] text-left hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
          {open ? <ChevronDown aria-hidden className="w-[14px] h-[14px] shrink-0" style={{ color: C.muted }} /> : <ChevronRight aria-hidden className="w-[14px] h-[14px] shrink-0" style={{ color: C.muted }} />}
          <span aria-hidden className="size-[10px] rounded-full shrink-0" style={{ background: c.color }} />
          <span className="text-[16px] font-medium truncate" style={{ color: C.text }}>{c.name}</span>
          {!open && mine.length > 0 && <span className="text-[13px]" style={{ color: C.hint }}>{planned_.length} {planned_.length === 1 ? "task" : "tasks"}</span>}
        </button>
        {pts
          ? <span title={`${pts} pts`} className="text-[15px] font-medium" style={{ color: C.text }}>{done}h <span className="font-normal" style={{ color: C.muted }}>/ {planned}h</span><span className="sr-only"> · {pts} pts</span></span>
          : <Badge label="Parked" color={C.warning} bg={tint(C.warning, 9)} />}
        <GhostBtn sm onClick={() => openModal({ type: "category", mode: "edit", initial: c })}><Pencil aria-hidden className="w-[12px] h-[12px]" />Edit<span className="sr-only"> {c.name}</span></GhostBtn>
      </div>
      {planned > 0 && (
        <span aria-hidden className="block h-[6px] rounded-full overflow-hidden mt-[8px]" style={{ background: C.bg }}>
          <span className="block h-full rounded-full" style={{ background: c.color, width: `${Math.min(done / planned, 1) * 100}%` }} />
        </span>
      )}
      {open && planned_.length > 0 && <ul className="flex flex-col mt-[6px]">{planned_.map((t) => <TaskRow key={t.id} t={t} />)}</ul>}
      {open && other.length > 0 && (
        <>
          <button type="button" data-not-this-week aria-expanded={showOther} onClick={() => setShowOther((v) => !v)}
            className="mt-[4px] min-h-[36px] flex items-center gap-[6px] px-[8px] rounded-[8px] text-[12px] hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ color: C.muted }}>
            {showOther ? <ChevronDown aria-hidden className="w-[13px] h-[13px]" /> : <ChevronRight aria-hidden className="w-[13px] h-[13px]" />}Not this week ({other.length})
          </button>
          {showOther && <ul className="flex flex-col">{other.map((t) => <TaskRow key={t.id} t={t} />)}</ul>}
        </>
      )}
    </li>
  );
}

function WeeklyPlan() {
  const { goal, tasks, points, rebalances, openModal } = useApp();
  const p = goalProgress(goal, tasks);
  const areas = dynamicCats().filter((c) => (points[c.id] ?? 0) > 0 || tasks.some((t) => t.area === c.id));
  return (
    <section className={`${CARD} flex-1`} style={{ fontFamily: FONT }}>
      <CardTitle title="Weekly plan"
        action={<OutlineBtn sm onClick={() => openModal({ type: "rebalance" })}><RotateCcw aria-hidden className="w-[14px] h-[14px]" />Rebalance</OutlineBtn>} />
      <div className="rounded-[12px] p-[16px] mb-[16px]" style={{ background: C.bg }}>
        <p className="text-[16px] leading-[24px] font-medium" style={{ color: C.text }}>{goal.text}</p>
        <p className="text-[13px] mt-[6px]" style={{ color: C.muted }}>{goalCopy(p)}</p>
        {p.total > 0 && (
          <span aria-hidden className="block h-[6px] rounded-full overflow-hidden mt-[10px]" style={{ background: C.card }}>
            <span className="block h-full rounded-full" style={{ width: `${(p.done / p.total) * 100}%`, background: C.success }} />
          </span>
        )}
      </div>
      <div data-areas>
        <h3 className="sr-only">Areas</h3>
        <ul>{areas.map((c) => <AreaBlock key={c.id} c={c} />)}</ul>
        {rebalances.length > 0 && (
          <p data-rebalance-history className="text-[12px] pt-[12px]" style={{ color: C.muted, borderTop: `1px solid ${C.border}` }}>
            <span className="font-medium" style={{ color: C.text }}>Changes this week</span>
            {rebalances.map((e, i) => {
              const changed = Object.keys({ ...e.before, ...e.after }).filter((k) => (e.before[k] ?? 0) !== (e.after[k] ?? 0));
              return <span key={i}> · <span style={{ fontFamily: MONO }}>{WEEK_DAYS[e.day]} {hm(e.minutes)}</span> {changed.map((k) => `${categoryById(k)?.name ?? k} ${e.before[k] ?? 0}→${e.after[k] ?? 0}`).join(" · ")}</span>;
            })}
          </p>
        )}
      </div>
    </section>
  );
}

/** The week's closing action — last on the page, after everything it reviews. */
function WrapUpRow({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const sunday = TODAY_IDX === 6;
  return (
    <section data-wrapup={sunday ? "primary" : "quiet"} className={`${CARD} flex flex-wrap items-center justify-between gap-[12px]`} style={{ fontFamily: FONT }}>
      <span className="text-[13px]" style={{ color: C.muted }}>{sunday ? "Your week ends tonight. Review it and plan the next one." : "The week closes Sunday. You can plan next week early."}</span>
      {sunday
        ? <PrimaryBtn sm onClick={() => onNavigate("wrapup")}>Wrap up the week<ArrowRight aria-hidden className="w-[14px] h-[14px]" /></PrimaryBtn>
        : <GhostBtn sm onClick={() => onNavigate("wrapup")}>Wrap up the week</GhostBtn>}
    </section>
  );
}

// ── Other weeks: honest states, nothing created ──────────────────────────────
function OtherWeek({ view, onNavigate }: { view: View; onNavigate: (p: Page) => void }) {
  const n = WEEK_NUMBER + (view === "previous" ? -1 : 1);
  const label = weekLabel(view === "previous" ? -1 : 1);
  return (
    <section className={CARD} style={{ fontFamily: FONT }}>
      {view === "previous" ? (
        <>
          <h2 className="text-[16px] font-medium" style={{ color: C.text }}>Week {n} · {label} isn't kept</h2>
          <p className="text-[14px] mt-[6px]" style={{ color: C.muted }}>This prototype stores only the current week, so there's no record to review here.</p>
        </>
      ) : (
        <>
          <h2 className="text-[16px] font-medium" style={{ color: C.text }}>Week {n} · {label} · not planned yet</h2>
          <p className="text-[14px] mt-[6px]" style={{ color: C.muted }}>Next week's goal and points are set in the wrap-up, which also carries over unfinished tasks. Opening it doesn't change anything until you start the week.</p>
          <div className="mt-[12px]"><GhostBtn sm onClick={() => onNavigate("wrapup")}>Open the wrap-up<ArrowRight aria-hidden className="w-[13px] h-[13px]" /></GhostBtn></div>
        </>
      )}
    </section>
  );
}

export function WeekPage({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const [offset, setOffset] = useState(0);
  const view: View = offset < 0 ? "previous" : offset > 0 ? "upcoming" : "current";
  return (
    <div className={PAGE} data-week-view={view}>
      <WeekHeader offset={offset} setOffset={setOffset} />
      {view !== "current" ? <OtherWeek view={view} onNavigate={onNavigate} /> : (
        <>
          {/* plan first (what the week is for), then the record of what happened, then the close */}
          <WeekSummary />
          <WeeklyPlan />
          <TimeGrid />
          <WrapUpRow onNavigate={onNavigate} />
        </>
      )}
    </div>
  );
}
