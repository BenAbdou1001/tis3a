// today.tsx — the daily command center: a focus panel (what to do now), the day as a
// time-blocked agenda anchored on the prayers, habits, this week's progress, and an
// evening review. Presentation only: every figure and rule comes from app state.
import { useEffect, useRef, useState } from "react";
import { Play, Pause, Square, Clock, Moon, Check, Undo2, ArrowRight, Repeat, Pencil, Plus } from "lucide-react";
import { C, MONO, CARD, PAGE, CardTitle, tint, Badge, Dialog, Segmented, Chip, CheckToggle, PrimaryBtn, OutlineBtn, GhostBtn } from "./ui";
import type { Page, BlockType } from "./ui";
import { useApp, useWeekStats, usePlan, fmtDur, Field, Group, inputStyle } from "./features";
import { NOW, NOW_TIME, PRAYERS, TODAY_BLOCKS, CURRENT_BLOCK, PRAYER_NOW, NEXT_PRAYER, TIME_TO_NEXT, TODAY_IDX, WEEK_DAYS, WEEK_DATES, WEEK_LABEL, WEEK_NUMBER, WEEKLY_TARGET_HOURS, fmt, fmtHours, hm, categoryById, dynamicCats, blockByName, habitTime } from "./data";
import type { PrayerBlock } from "./data";
import { pickTask, goalProgress, timerReadout, areaMinutes, habitStatus, plannedHours } from "./model";
import type { Habit, Session } from "./model";
import { HabitSheet } from "./habits";
import { SessionDialog } from "./week";

const FONT = "'Poppins',sans-serif";
const DURATIONS = [["open", "Open"], ["30", "30m"], ["60", "1h"], ["90", "1h 30m"], ["120", "2h"]] as const;
type Dur = (typeof DURATIONS)[number][0];
const T = ({ t }: { t: number }) => <span style={{ fontFamily: MONO }}>{hm(((t % 1440) + 1440) % 1440)}</span>;
const MAGHRIB = PRAYERS.find((p) => p.name === "Maghrib")!.timeMin;
/** Minutes until the next prayer (it may be tomorrow's Fajr). */
const toNextPrayer = (NEXT_PRAYER.timeMin - NOW.minutes + 1440) % 1440;
const nextPrayerAt = NOW.minutes + toNextPrayer;

/** "Goal · 1 of 3 tasks done", or the prompt to define done when there are no goal tasks. */
export const goalCopy = (p: { done: number; total: number }) =>
  p.total === 0 ? "Goal · add the tasks that define done" : `Goal · ${p.done} of ${p.total} tasks done`;

const isFocusBlock = (b: PrayerBlock, types: Record<string, BlockType>) => (types[b.name] ?? b.type) === "dynamic";
const habitsDone = (hs: Habit[]) => hs.filter((h) => h.doneToday).length;

// ── Header ────────────────────────────────────────────────────────────────────
function TodayHeader() {
  const { habits, blockTypes, dayClosed, openDailyClose, undoClose } = useApp();
  const { today, todayMin } = useWeekStats();
  const greeting = NOW.minutes < 720 ? "Good morning" : NOW.minutes < 1020 ? "Good afternoon" : "Good evening";
  const complete = habits.length > 0 && habitsDone(habits) === habits.length
    && !TODAY_BLOCKS.some((b) => b.endMin > NOW.minutes && isFocusBlock(b, blockTypes));
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-[24px] gap-y-[12px]" style={{ fontFamily: FONT }}>
      <div className="min-w-0">
        <p className="text-[13px] leading-[20px] mb-[4px]" style={{ color: C.muted }}>{fmt.long(NOW.date)}</p>
        <h1 className="font-medium text-[28px] leading-[36px]" style={{ color: C.text }}>{greeting}, Ahmad</h1>
        <p className="text-[14px] leading-[22px] mt-[6px]" style={{ color: C.muted }}>
          <span data-now-header>{fmtHours(todayMin)} · {today.length} sessions today</span>
          {" · "}Habits {habitsDone(habits)} of {habits.length}
          {" · "}{NEXT_PRAYER.name} <T t={NEXT_PRAYER.timeMin} /> in {TIME_TO_NEXT}
          {complete && <span className="ml-[8px] inline-flex items-center gap-[4px] font-medium" style={{ color: C.success }}><Check aria-hidden className="w-[14px] h-[14px]" />Day complete</span>}
        </p>
      </div>
      {dayClosed ? (
        <div className="flex items-center gap-[8px] text-[13px]" style={{ color: C.muted }}>
          Day closed · {dayClosed.sessions} sessions · {dayClosed.hours}
          <GhostBtn sm onClick={undoClose}><Undo2 aria-hidden className="w-[13px] h-[13px]" />Undo</GhostBtn>
        </div>
      ) : NOW.minutes < MAGHRIB && (
        <OutlineBtn sm onClick={openDailyClose}><Moon aria-hidden className="w-[14px] h-[14px]" style={{ color: C.muted }} />Close today</OutlineBtn>
      )}
    </header>
  );
}

// ── Focus panel ───────────────────────────────────────────────────────────────
type FocusState = "ready" | "running" | "paused" | "saved" | "prayer" | "habit" | "pick" | "rest";

function FocusPanel() {
  const { timer, startTimer, pauseTimer, stopTimer, tasks, habits, toggleHabit, blockTypes, scheduleMode, points, sessions, goal, pendingFinish, resolveFinish, openModal } = useApp();
  const [dur, setDur] = useState<Dur>("open");
  const [override, setOverride] = useState<{ area: string; taskId?: number } | null>(null);
  const [changing, setChanging] = useState(false);
  const running = !!timer.area;

  // the override covers one session: once that session ends, the plan is back
  const wasRunning = useRef(running);
  useEffect(() => { if (wasRunning.current && !running) setOverride(null); wasRunning.current = running; }, [running]);

  const block = CURRENT_BLOCK;
  const isFocus = isFocusBlock(block, blockTypes);
  // "Arrange it for me" places an area in each focus block; "Just my hours" leaves the pick to you
  const todayPlan = usePlan()(TODAY_IDX); // empty in "Just my hours"
  const planned = isFocus ? todayPlan[block.name] ?? null : null;
  const saved = !running ? pendingFinish : null;
  const savedTask = saved?.taskId != null ? tasks.find((t) => t.id === saved.taskId) : undefined;
  const habitNow = !running && !override ? habits.find((h) => habitStatus(h, habitTime(h), NOW.minutes) === "now") : undefined;
  const pickable = scheduleMode === "hours" && isFocus && !running && !override
    ? dynamicCats().filter((c) => (points[c.id] ?? 0) > 0)
        .map((c) => ({ c, left: plannedHours(points[c.id] ?? 0) - areaMinutes(sessions, c.id) / 60 }))
        .sort((a, b) => b.left - a.left)
    : [];
  const areaId = running ? timer.area : override?.area ?? planned;
  const area = areaId ? categoryById(areaId) : undefined;
  const task = running
    ? tasks.find((t) => t.id === timer.taskId)
    : override?.taskId != null ? tasks.find((t) => t.id === override.taskId) : areaId ? pickTask(tasks, areaId) : undefined;
  const readout = timerReadout(timer.elapsed, timer.targetSeconds);
  const state: FocusState = running ? (timer.running ? "running" : "paused")
    : saved ? "saved" : PRAYER_NOW && !override ? "prayer" : habitNow ? "habit" : pickable.length ? "pick" : areaId ? "ready" : "rest";

  // prayer awareness: announce the next prayer 15 min ahead; flag a session that would run past it
  const end = running
    ? (timer.targetSeconds ? NOW.minutes + Math.max(0, Math.round((timer.targetSeconds - timer.elapsed) / 60)) : null)
    : dur !== "open" ? NOW.minutes + Number(dur) : null;
  const pastPrayer = end != null && end > nextPrayerAt;
  const soon = toNextPrayer > 0 && toNextPrayer <= 15;
  const TAG: Record<FocusState, [string, string]> = {
    ready: ["Ready", C.muted], prayer: ["Prayer time", C.primaryDark], running: ["Running", C.success], paused: ["Paused", C.warning], saved: ["Saved", C.success],
    habit: ["Habit time", C.routine], pick: ["Your pick", C.muted], rest: ["Rest", C.muted],
  };
  const showStart = state === "ready" || state === "saved" || state === "pick" || state === "rest";
  const start = () => areaId && startTimer({ area: areaId, taskId: task?.id, targetSeconds: dur === "open" ? undefined : Number(dur) * 60 });

  return (
    <section data-state={state} aria-label="Focus" className={`${CARD} flex flex-col gap-[20px]`}
      style={{ fontFamily: FONT, boxShadow: `inset 0 0 0 1px ${C.border}, 0 1px 2px rgba(0,0,0,0.04)` }}>
      <div className="flex flex-wrap items-center justify-between gap-[8px]">
        <span className="text-[13px] font-medium" style={{ color: C.muted }}>
          {state === "prayer" && PRAYER_NOW ? <>{PRAYER_NOW.name} · <T t={PRAYER_NOW.timeMin} /></> : <>{block.label} · until <T t={block.endMin} /></>}
        </span>
        <span className="text-[12px] font-medium px-[8px] py-[2px] rounded-full" style={{ background: tint(TAG[state][1], 12), color: TAG[state][1] }}>{TAG[state][0]}</span>
      </div>

      {saved && (
        <div role="status" className="rounded-[12px] px-[16px] py-[12px] flex flex-wrap items-center gap-[12px]" style={{ background: tint(C.success, 8) }}>
          <span className="text-[14px] flex-1 min-w-[200px]" style={{ color: C.text }}>
            Saved · {fmtDur(saved.minutes)} · {categoryById(saved.area)?.name}
            {savedTask && <><br /><span className="font-medium">Finished "{savedTask.title}"?</span></>}
          </span>
          {savedTask ? (
            <span className="flex gap-[8px]">
              <OutlineBtn sm onClick={() => resolveFinish(false)}>Not yet</OutlineBtn>
              <PrimaryBtn sm onClick={() => resolveFinish(true)}><Check aria-hidden className="w-[14px] h-[14px]" />Yes, done</PrimaryBtn>
            </span>
          ) : <GhostBtn sm onClick={() => resolveFinish(false)}>OK</GhostBtn>}
        </div>
      )}

      {state === "prayer" && PRAYER_NOW ? (
        <div>
          <h2 className="font-medium text-[24px] leading-[1.25]" style={{ color: C.text }}>{PRAYER_NOW.name} · prayer time</h2>
          <p className="text-[14px] leading-[22px] mt-[6px] flex flex-wrap items-center gap-x-[6px]" style={{ color: C.muted }}>
            Next: {block.label} at <T t={block.startMin} />
            {area ? <> · <span aria-hidden className="size-[8px] rounded-full inline-block" style={{ background: area.color }} />{area.name}{task ? ` · ${task.title}` : ""}</> : isFocus ? " · focus time" : " · rest"}
          </p>
        </div>
      ) : (
      <div>
        <div className="flex flex-wrap items-center gap-x-[10px] gap-y-[4px] mb-[6px]">
          <span aria-hidden className="size-[10px] rounded-full shrink-0" style={{ background: habitNow?.color ?? area?.color ?? C.hint }} />
          <span data-now-area className="text-[15px] font-medium" style={{ color: C.text }}>{habitNow?.name ?? area?.name ?? (pickable.length ? "Focus time" : "Rest")}</span>
          {task && !habitNow && goal.taskIds.includes(task.id) && <Badge label="Goal task" color={C.primaryDark} bg={C.primaryLight} />}
          {override && !running && <Badge label="This session only" color={C.muted} bg={C.bg} />}
        </div>
        <h2 className={`font-medium leading-[1.25] ${running ? "text-[18px]" : "text-[24px]"}`} style={{ color: C.text }}>
          {habitNow ? <>Same time every day · until <T t={habitTime(habitNow).end} /></>
            : pickable.length ? "What are you working on?"
            : task?.title ?? (area ? "No task planned — the session logs to the area" : isFocus ? "Nothing planned here" : "Rest time")}
        </h2>
        {!habitNow && task?.description && <p className="text-[14px] leading-[22px] mt-[6px] line-clamp-2" style={{ color: C.muted }}>{task.description}</p>}
        {state === "ready" && area && !override && (
          <p data-reason className="text-[12px] leading-[18px] mt-[8px]" style={{ color: C.hint }}>
            From your plan: {area.name} has {points[area.id] ?? 0} of 9 points this week
            {task ? (goal.taskIds.includes(task.id) ? " · goal tasks come first" : ` · next open task in ${area.name}`) : ""}
          </p>
        )}
        {!task && !habitNow && !pickable.length && !area && <p className="text-[14px] mt-[6px]" style={{ color: C.muted }}>{isFocus ? "Pick an area with Change." : "Rest until the block ends, or pick something with Change."}</p>}
      </div>
      )}

      {running && (
        <div className="flex flex-col gap-[8px]" style={{ opacity: state === "paused" ? 0.55 : 1 }}>
          <span role="timer" className="text-[44px] leading-none tracking-tight" style={{ color: readout.over ? C.warning : C.text, fontFamily: MONO }}>{readout.text}</span>
          {timer.targetSeconds ? (
            <span aria-hidden className="h-[6px] rounded-full overflow-hidden" style={{ background: C.bg }}>
              <span className="block h-full rounded-full" style={{ width: `${Math.min(1, timer.elapsed / timer.targetSeconds) * 100}%`, background: readout.over ? C.warning : area?.color ?? C.primary }} />
            </span>
          ) : null}
          <span className="text-[13px]" style={{ color: readout.over ? C.warning : C.muted }}>
            {readout.over ? "Past the time you chose" : timer.targetSeconds ? <>Counting down · ends <T t={end ?? NOW.minutes} /></> : "Open session · counting up"}
          </span>
        </div>
      )}

      {(soon || pastPrayer) && (
        <p className="flex items-start gap-[8px] text-[13px] rounded-[10px] px-[12px] py-[8px]" style={{ background: tint(C.warning, 9), color: C.text }}>
          <Clock aria-hidden className="w-[15px] h-[15px] mt-[2px] shrink-0" style={{ color: C.warning }} />
          <span>
            {soon && <>{NEXT_PRAYER.name} in {toNextPrayer} min{pastPrayer ? ". " : ""}</>}
            {pastPrayer && <>Ends <T t={end!} /> — after {NEXT_PRAYER.name} <T t={NEXT_PRAYER.timeMin} /></>}
          </span>
        </p>
      )}

      {state === "prayer" ? (
        <div><GhostBtn sm onClick={() => setChanging(true)}><Repeat aria-hidden className="w-[14px] h-[14px]" />Start something now</GhostBtn></div>
      ) : state === "habit" && habitNow ? (
        <div className="flex flex-wrap gap-[8px] items-center">
          <PrimaryBtn onClick={() => toggleHabit(habitNow.id)}><Check aria-hidden className="w-[16px] h-[16px]" />Done</PrimaryBtn>
          <OutlineBtn onClick={() => setChanging(true)}><Repeat aria-hidden className="w-[16px] h-[16px]" style={{ color: C.muted }} />Focus instead</OutlineBtn>
        </div>
      ) : running ? (
        <div className="flex flex-wrap gap-[8px] items-center">
          {state === "paused"
            ? <PrimaryBtn onClick={pauseTimer}><Play aria-hidden className="w-[16px] h-[16px]" />Resume</PrimaryBtn>
            : <OutlineBtn onClick={pauseTimer}><Pause aria-hidden className="w-[16px] h-[16px]" style={{ color: C.muted }} />Pause</OutlineBtn>}
          <OutlineBtn onClick={stopTimer}><Square aria-hidden className="w-[16px] h-[16px]" style={{ color: C.danger }} />Stop</OutlineBtn>
        </div>
      ) : showStart && (
        <div className="flex flex-col gap-[12px]">
          {pickable.length > 0 && (
            <div role="group" aria-label="What are you working on?" className="flex gap-[8px] flex-wrap">
              {pickable.map(({ c, left }) => (
                <Chip key={c.id} selected={false} onClick={() => setOverride({ area: c.id })} color={c.color} dot>{c.name} · {Math.max(0, +left.toFixed(1))}h left</Chip>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-[8px] items-center">
            <div className="w-full sm:w-auto [&>button]:w-full [&>button]:justify-center"><PrimaryBtn disabled={!areaId} onClick={start}><Play aria-hidden className="w-[16px] h-[16px]" />Start</PrimaryBtn></div>
            <Segmented small label="Duration" value={dur} onChange={setDur} options={DURATIONS} />
            <div className="flex flex-wrap gap-[8px] sm:ml-auto">
            <GhostBtn sm onClick={() => setChanging(true)}><Repeat aria-hidden className="w-[14px] h-[14px]" />Change</GhostBtn>
            {task && <GhostBtn sm onClick={() => openModal({ type: "task", mode: "edit", initial: task })}><Pencil aria-hidden className="w-[13px] h-[13px]" />Edit task</GhostBtn>}
            </div>
          </div>
        </div>
      )}

      {changing && <ChangeFocusDialog value={override ?? (areaId ? { area: areaId, taskId: task?.id } : null)} onChange={setOverride} onClose={() => setChanging(false)} />}
    </section>
  );
}

/** Shell fallback for the Finish question when Stop happened on another page; on Today it's inline. */
export function FinishPrompt({ page }: { page: Page }) {
  const { pendingFinish, resolveFinish, tasks } = useApp();
  const task = pendingFinish?.taskId != null ? tasks.find((t) => t.id === pendingFinish.taskId) : undefined;
  if (!task || page === "today") return null;
  return (
    <Dialog title={`Finished "${task.title}"?`} width={440} onClose={() => resolveFinish(false)}
      foot={<div className="ml-auto flex gap-[10px]">
        <OutlineBtn sm onClick={() => resolveFinish(false)}>Not yet</OutlineBtn>
        <PrimaryBtn sm onClick={() => resolveFinish(true)}><Check aria-hidden className="w-[14px] h-[14px]" />Yes, done</PrimaryBtn>
      </div>}>
      <p className="text-[14px]" style={{ color: C.muted, fontFamily: FONT }}>Session saved. If the task is done, the next one comes up.</p>
    </Dialog>
  );
}

// ── Day agenda: blocks anchored on the prayers ───────────────────────────────
const prayerAfter = (b: PrayerBlock) => b.name.startsWith("before_") ? PRAYERS.find((p) => p.name.toLowerCase() === b.name.slice(7)) : undefined;

function DayAgenda() {
  const { sessions } = useApp();
  const [logging, setLogging] = useState(false);
  const [openBlock, setOpenBlock] = useState<PrayerBlock | null>(null);
  const [detail, setDetail] = useState<Session | null>(null);
  const today = sessions.filter((s) => s.day === TODAY_IDX);
  // only what's left of the day: past blocks are on Week's time log; earlier work is logged from the header
  const ahead = TODAY_BLOCKS.filter((b) => b.endMin > NOW.minutes);

  return (
    <section data-agenda className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title="Rest of your day" sub="Blocks between the prayers · tap a block to log work or change it"
        action={<GhostBtn sm onClick={() => setLogging(true)}><Plus aria-hidden className="w-[13px] h-[13px]" />Log earlier work</GhostBtn>} />
      <ol className="flex flex-col">
        {PRAYER_NOW && (
          <li data-prayer-now className="grid gap-x-[12px] items-center py-[6px]" style={{ gridTemplateColumns: "44px minmax(0,1fr)" }}>
            <span className="text-[12px] font-medium" style={{ color: C.text }}><T t={PRAYER_NOW.timeMin} /></span>
            <span className="flex items-center gap-[10px]">
              <span className="text-[13px] font-medium" style={{ color: C.text }}>{PRAYER_NOW.name}</span>
              <span className="text-[11px] font-medium px-[6px] rounded-[4px]" style={{ background: C.primaryDark, color: C.onFill, fontFamily: MONO }}>Now {NOW_TIME}</span>
              <span aria-hidden className="flex-1 h-[2px] rounded-full" style={{ background: C.primary }} />
            </span>
          </li>
        )}
        {ahead.map((b) => <BlockGroup key={b.name} b={b} sessions={today.filter((s) => s.block === b.name)} onOpen={() => setOpenBlock(b)} onSession={setDetail} />)}
      </ol>
      {!ahead.length && <p className="text-[13px]" style={{ color: C.muted }}>The day's blocks are done.</p>}
      {logging && <LogSessionDialog day={TODAY_IDX} onClose={() => setLogging(false)} />}
      {openBlock && <BlockDialog block={openBlock} onClose={() => setOpenBlock(null)} />}
      {detail && <SessionDialog s={detail} onClose={() => setDetail(null)} />}
    </section>
  );
}

function BlockGroup({ b, sessions, onOpen, onSession }: { b: PrayerBlock; sessions: Session[]; onOpen: () => void; onSession: (s: Session) => void }) {
  const { habits, toggleHabit, blockTypes, tasks } = useApp();
  const isPast = b.endMin <= NOW.minutes;
  const isNow = b.startMin <= NOW.minutes && NOW.minutes < b.endMin;
  const focus = isFocusBlock(b, blockTypes);
  const areaId = usePlan()(TODAY_IDX)[b.name];
  const planned = focus && areaId ? categoryById(areaId) : undefined;
  const accent = planned?.color ?? (focus ? C.dynamic : C.border);
  const prayer = prayerAfter(b);
  const logged = sessions.reduce((a, s) => a + s.minutes, 0);
  type Item = { at: number; node: React.ReactNode };
  const items: Item[] = [
    ...sessions.map((s) => {
      const c = categoryById(s.area);
      const t = tasks.find((x) => x.id === s.taskId);
      return { at: s.start, node: (
        <button type="button" key={`s${s.id}`} aria-label={`${c?.name ?? s.area} · ${hm(s.start)} · ${s.minutes}m`} onClick={() => onSession(s)}
          className="w-full min-h-[40px] flex items-center gap-[10px] px-[8px] rounded-[8px] text-left hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
          <span className="text-[12px] w-[40px] shrink-0" style={{ color: C.hint }}><T t={s.start} /></span>
          <span aria-hidden className="size-[8px] rounded-full shrink-0" style={{ background: c?.color }} />
          <span className="flex-1 min-w-0 text-[13px] truncate" style={{ color: C.text }}>{c?.name}{t ? <span style={{ color: C.muted }}> · {t.title}</span> : null}</span>
          <span className="text-[12px] shrink-0" style={{ color: C.muted }}>{fmtDur(s.minutes)}</span>
        </button>) };
    }),
    ...habits.filter((h) => h.block === b.name).map((h) => {
      const w = habitTime(h);
      return { at: w.start, node: (
        <div key={`h${h.id}`} className="min-h-[40px] flex items-center gap-[10px] px-[8px]">
          <span className="text-[12px] w-[40px] shrink-0" style={{ color: C.hint }}><T t={w.start} /></span>
          <CheckToggle size={20} checked={h.doneToday} onChange={() => toggleHabit(h.id)} label={`${h.name} at ${hm(w.start)}`} color={h.color} />
          <span className="flex-1 min-w-0 text-[13px]" style={{ color: C.text }}>{h.name} <span style={{ color: C.hint }}>· habit · {fmtDur(h.minutes)}</span></span>
          <HabitState h={h} quiet />
        </div>) };
    }),
    ...(isNow ? [{ at: NOW.minutes, node: (
      <div key="now" data-now-line className="flex items-center gap-[8px] py-[4px]" aria-label={`Now ${NOW_TIME}`}>
        <span className="text-[11px] font-medium px-[6px] rounded-[4px]" style={{ background: C.primaryDark, color: C.onFill, fontFamily: MONO }}>Now {NOW_TIME}</span>
        <span aria-hidden className="flex-1 h-[2px] rounded-full" style={{ background: C.primary }} />
      </div>) }] : []),
  ].sort((x, y) => x.at - y.at);

  return (
    <li className="flex flex-col">
      <div className="grid gap-x-[12px] py-[6px]" style={{ gridTemplateColumns: "44px minmax(0,1fr)" }}>
        <span className="text-[12px] pt-[12px]" style={{ color: isPast ? C.hint : C.muted }}><T t={b.startMin} /></span>
        <div className="rounded-[12px] min-w-0" style={{
          background: isNow ? tint(accent, 7) : "transparent",
          boxShadow: `inset 3px 0 0 ${isPast ? tint(accent, 45) : accent}${isNow ? `, inset 0 0 0 1px ${tint(accent, 35)}` : ""}`,
          opacity: isPast ? 0.85 : 1,
        }}>
          <button type="button" aria-label={`${b.label}, ${b.start}–${b.end}`} onClick={onOpen}
            className="w-full min-h-[44px] flex flex-wrap items-center gap-x-[10px] gap-y-[2px] pl-[14px] pr-[10px] py-[8px] rounded-[12px] text-left hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
            <span className="text-[14px] font-medium" style={{ color: C.text }}>{b.label}</span>
            {isNow && <span className="text-[12px]" style={{ color: C.muted }}>until <T t={b.endMin} /></span>}
            <span className="ml-auto text-[12px] font-medium flex items-center gap-[6px]" style={{ color: focus ? C.text : C.hint }}>
              {isPast ? (logged ? `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"} · ${fmtHours(logged)}` : "Nothing logged")
                : planned ? <><span aria-hidden className="size-[8px] rounded-full" style={{ background: planned.color }} />{planned.name}</>
                : focus ? "Focus time" : "Rest"}
            </span>
          </button>
          {items.length > 0 && <div className="flex flex-col pl-[6px] pr-[4px] pb-[6px]">{items.map((i) => i.node)}</div>}
        </div>
      </div>
      {prayer && prayer.name !== PRAYER_NOW?.name && (
        <div className="grid gap-x-[12px] items-center py-[4px]" style={{ gridTemplateColumns: "44px minmax(0,1fr)" }}>
          <span className="text-[12px] font-medium" style={{ color: C.text }}><T t={prayer.timeMin} /></span>
          <span className="flex items-center gap-[10px]">
            <span className="text-[13px] font-medium" style={{ color: C.text }}>{prayer.name}</span>
            {prayer.name === NEXT_PRAYER.name && prayer.timeMin > NOW.minutes && <span className="text-[12px]" style={{ color: C.primaryDark }}>in {TIME_TO_NEXT}</span>}
            <span aria-hidden className="flex-1 h-px" style={{ background: C.borderStrong }} />
          </span>
        </div>
      )}
    </li>
  );
}

// ── Side: evening review, habits, this week ──────────────────────────────────
function EveningReview() {
  const { dayClosed, openDailyClose, habits, tasks } = useApp();
  const { today, todayMin } = useWeekStats();
  if (NOW.minutes < MAGHRIB || dayClosed) return null;
  const missed = habits.filter((h) => !h.doneToday).length;
  const open = tasks.filter((t) => !t.done && today.some((s) => s.taskId === t.id)).length;
  return (
    <section className={CARD} style={{ fontFamily: FONT, boxShadow: `inset 0 0 0 1px ${tint(C.primary, 35)}` }}>
      <CardTitle title="Close the day" sub="After Maghrib · a two-minute review" />
      <ul className="flex flex-col gap-[6px] text-[13px] mb-[16px]" style={{ color: C.text }}>
        <li>{fmtHours(todayMin)} over {today.length} sessions</li>
        <li style={{ color: missed ? C.warning : C.text }}>{missed ? `${missed} ${missed === 1 ? "habit" : "habits"} still open` : "Every habit done"}</li>
        {open > 0 && <li>{open} worked-on {open === 1 ? "task isn't" : "tasks aren't"} done yet</li>}
      </ul>
      <PrimaryBtn sm onClick={openDailyClose}><Moon aria-hidden className="w-[14px] h-[14px]" />Review and close</PrimaryBtn>
    </section>
  );
}

function HabitsStrip({ onOpen, onAdd }: { onOpen: (id: string) => void; onAdd: () => void }) {
  const { habits, toggleHabit } = useApp();
  // missed ones first: they're the ones that still need a slot today
  const rank = (h: Habit) => (habitStatus(h, habitTime(h), NOW.minutes) === "missed" ? 0 : 1);
  const ordered = [...habits].sort((a, b) => rank(a) - rank(b));
  return (
    <section className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title="Habits" sub={`${habitsDone(habits)} of ${habits.length} done today`} action={<GhostBtn sm onClick={onAdd}><Plus aria-hidden className="w-[13px] h-[13px]" />Add habit</GhostBtn>} />
      <ul data-habits-list className="flex flex-col gap-[4px]">
        {ordered.map((h) => (
          <li key={h.id} data-habit={h.name} className="flex items-center gap-[12px] min-h-[44px]">
            <CheckToggle checked={h.doneToday} onChange={() => toggleHabit(h.id)} label={`${h.name} done today`} color={h.color} />
            <button type="button" aria-label={`Open ${h.name}`} onClick={() => onOpen(h.id)}
              className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-[8px] px-[8px] rounded-[8px] text-left hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
              <span className="min-w-0">
                <span className="block text-[14px] font-medium truncate" style={{ color: C.text }}>{h.name}</span>
                <span className="block text-[12px] whitespace-nowrap" style={{ color: C.hint }}>{blockByName(h.block)?.label} · {fmtDur(h.minutes)}</span>
              </span>
              <HabitState h={h} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WeekCard({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { goal, tasks } = useApp();
  const { today, todayMin, weekMin } = useWeekStats();
  const p = goalProgress(goal, tasks);
  const byArea = [...new Set(today.map((s) => s.area))]
    .map((a) => ({ a, min: areaMinutes(today, a) })).sort((x, y) => y.min - x.min);
  const goalToday = goal.taskIds.filter((id) => today.some((s) => s.taskId === id)).length;
  return (
    <section className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title="This week" sub={goalCopy(p)} action={<GhostBtn sm onClick={() => onNavigate("week")}>Open week<ArrowRight aria-hidden className="w-[13px] h-[13px]" /></GhostBtn>} />
      <p className="text-[14px] leading-[21px] line-clamp-2" style={{ color: C.text }}>{goal.text}</p>
      {p.total > 0 && (
        <span aria-hidden className="block h-[6px] rounded-full overflow-hidden mt-[10px]" style={{ background: C.bg }}>
          <span className="block h-full rounded-full" style={{ width: `${(p.done / p.total) * 100}%`, background: C.success }} />
        </span>
      )}
      <div className="flex items-baseline justify-between mt-[16px] text-[13px]">
        <span style={{ color: C.muted }}>Focus this week</span>
        <span style={{ color: C.text }}>{fmtHours(weekMin)} of {WEEKLY_TARGET_HOURS}h</span>
      </div>
      <span aria-hidden className="block h-[6px] rounded-full overflow-hidden mt-[6px]" style={{ background: C.bg }}>
        <span className="block h-full rounded-full" style={{ width: `${Math.min(1, weekMin / 60 / WEEKLY_TARGET_HOURS) * 100}%`, background: C.dynamic }} />
      </span>
      <p className="text-[13px] mt-[12px]" style={{ color: C.muted }}>
        {todayMin ? <>Today +{fmtHours(todayMin)} · {byArea.map(({ a, min }) => `${categoryById(a)?.name} ${fmtHours(min)}`).join(" · ")}</> : "Nothing logged today yet"}
        {goalToday > 0 && <><br />{goalToday} goal {goalToday === 1 ? "task" : "tasks"} moved today</>}
      </p>
    </section>
  );
}

// ── Dialogs and pieces kept from before ──────────────────────────────────────
function ChangeFocusDialog({ value, onChange, onClose }: {
  value: { area: string; taskId?: number } | null; onChange: (v: { area: string; taskId?: number }) => void; onClose: () => void;
}) {
  const { tasks } = useApp();
  const area = value?.area;
  const open = tasks.filter((t) => t.area === area && !t.done);
  return (
    <Dialog title="Work on something else" subtitle="For this session only — your plan stays as it is" width={480} onClose={onClose}
      foot={<span className="ml-auto"><PrimaryBtn sm onClick={onClose}>Done</PrimaryBtn></span>}>
      <div className="flex flex-col gap-[16px]">
        <Group label="Area">
          <div className="flex gap-[8px] flex-wrap">
            {dynamicCats().map((c) => (
              <Chip key={c.id} selected={area === c.id} onClick={() => onChange({ area: c.id })} color={c.color} dot>{c.name}</Chip>
            ))}
          </div>
        </Group>
        {area && (
          <Group label="Task (optional)">
            {open.length === 0 ? (
              <p className="text-[13px]" style={{ color: C.hint }}>No open tasks in this area.</p>
            ) : (
              <div className="flex gap-[8px] flex-wrap">
                {open.map((t) => (
                  <Chip key={t.id} selected={value?.taskId === t.id} onClick={() => onChange({ area, taskId: value?.taskId === t.id ? undefined : t.id })}>{t.title}</Chip>
                ))}
              </div>
            )}
          </Group>
        )}
      </div>
    </Dialog>
  );
}

const TYPE_OPTS = [["dynamic", "Focus"], ["skip", "Rest"]] as const;
const LOG_DURS = [15, 30, 45, 60, 90, 120, 180];
/** "14:05", "14.05", "1405", "9:5" → minutes of the day; null if it isn't a time. */
const parseHm = (v: string) => {
  const t = v.trim();
  const m = /^(\d{1,2})[:.h](\d{1,2})$/.exec(t) ?? (/^\d{3,4}$/.test(t) ? [t, t.slice(0, -2), t.slice(-2)] : null);
  if (!m) return null;
  const h = Number(m[1]), mm = Number(m[2]);
  return h < 24 && mm < 60 ? h * 60 + mm : null;
};

/** The first minute of a block not covered by a session that day. */
const firstFree = (mine: Session[], b: PrayerBlock) =>
  Math.max(b.startMin, ...mine.filter((x) => x.start < b.endMin && x.start + x.minutes > b.startMin).map((x) => x.start + x.minutes));
/** The block a session is filed under: the one its start falls in (during a prayer, the block after it). */
const blockFor = (start: number) =>
  TODAY_BLOCKS.find((b) => b.startMin <= start && start < b.endMin) ?? TODAY_BLOCKS.find((b) => b.startMin > start) ?? TODAY_BLOCKS[TODAY_BLOCKS.length - 1];

/** Log work already done: what (area, then a task from that area), then when (day, then a length preset or Custom start–end).
 *  Defaults: the day it was opened on, the block's planned area and suggested task, starting at the block's first free
 *  minute with the longest preset (≤ 1h 30m) that fits before the block ends and before now — else Custom with that free gap. */
function useLogForm(block: PrayerBlock, onLogged: () => void, initialDay = TODAY_IDX) {
  const { sessions, tasks, addSession, removeSession, showToast } = useApp();
  const areas = dynamicCats();
  const plan = usePlan();
  const defaults = (d: number) => {
    const st = Math.min(firstFree(sessions.filter((x) => x.day === d), block), block.endMin);
    const cap = d === TODAY_IDX ? Math.min(block.endMin, NOW.minutes) : block.endMin;
    const fit = [...LOG_DURS].reverse().find((x) => x <= 90 && st + x <= cap);
    if (fit) return { times: [hm(st), hm(st + fit)] as [string, string], custom: false };
    const e = Math.min(cap, st + 90);
    return { times: [hm(st), hm(e > st ? e : st + 30)] as [string, string], custom: true };
  };
  const first = defaults(initialDay);
  const [day, setDayState] = useState(initialDay);
  const [area, setAreaState] = useState(plan(initialDay)[block.name] ?? areas[0]?.id ?? "");
  const [taskId, setTaskId] = useState<number | undefined>(() => pickTask(tasks, area)?.id);
  const [[startT, endT], setTimes] = useState(first.times);
  const [custom, setCustom] = useState(first.custom);
  const [touched, setTouched] = useState(false);
  const start = parseHm(startT), end = parseHm(endT);
  const minutes = start != null && end != null && end > start ? end - start : 0;
  const latest = day === TODAY_IDX ? NOW.minutes : 1440; // today's work can't end after now

  const setDay = (d: number) => { setDayState(d); if (!touched) { const n = defaults(d); setTimes(n.times); setCustom(n.custom); } };
  const setArea = (a: string) => { setAreaState(a); setTaskId(pickTask(tasks, a)?.id); };
  const pickLength = (d: number) => { if (start != null) { setTouched(true); setCustom(false); setTimes([hm(start), hm(start + d)]); } };
  const setStart = (v: string) => { // moving the start keeps the length
    setTouched(true);
    const st = parseHm(v);
    setTimes([v, st != null && minutes > 0 && st + minutes < 1440 ? hm(st + minutes) : endT]);
  };
  const setEnd = (v: string) => { setTouched(true); setTimes([startT, v]); };
  const tidy = () => setTimes([start != null ? hm(start) : startT, end != null ? hm(end) : endT]); // "1405" → "14:05" on blur
  const toCustom = (t: [string, string]) => { setTouched(true); setCustom(true); setTimes(t); };

  // what's wrong, said under the time, with a one-tap fix when there's an obvious one (fixes open Custom so the change is visible)
  const overlap = start != null && end != null && end > start ? sessions.find((x) => x.day === day && x.start < end && start < x.start + x.minutes) : undefined;
  type Problem = { text: string; fix?: { label: string; run: () => void } };
  const problem: Problem | null =
    start == null ? { text: "Start isn't a time. Type it like 14:05." }
    : end == null ? { text: "End isn't a time. Type it like 15:30." }
    : end <= start ? { text: "The end is before the start." }
    : end > latest ? { text: `That ends after now (${NOW_TIME}). Today's work has to be finished.`, fix: NOW.minutes > start ? { label: `End at ${NOW_TIME}`, run: () => toCustom([hm(start), NOW_TIME]) } : undefined }
    : overlap ? (() => {
        const oEnd = overlap.start + overlap.minutes;
        const text = `Overlaps your ${categoryById(overlap.area)?.name ?? ""} session ${hm(overlap.start)}–${hm(oEnd)}.`;
        return overlap.start > start
          ? { text, fix: { label: `End at ${hm(overlap.start)}`, run: () => toCustom([hm(start), hm(overlap.start)]) } }
          : { text, fix: oEnd + minutes <= latest ? { label: `Start at ${hm(oEnd)}`, run: () => toCustom([hm(oEnd), hm(oEnd + minutes)]) } : undefined };
      })()
    : null;
  const canLog = !problem && !!area;

  // where it lands: the block it's filed under, and any prayer it crosses
  const filed = start != null ? blockFor(start) : undefined;
  const crossed = start != null && end != null ? PRAYERS.filter((p) => start < p.timeMin && p.timeMin < end) : [];
  const fit = !filed || !minutes ? ""
    : `${filed === block ? "Inside" : "Filed under"} ${filed.label} (${filed.start}–${filed.end})${end! > filed.endMin ? " · runs past its end" : ""}${crossed.length ? ` · crosses ${crossed.map((p) => `${p.name} ${p.time}`).join(", ")}` : ""}`;

  const open = tasks.filter((t) => t.area === area && !t.done);
  const planned = open.filter((t) => t.thisWeek), unplanned = open.filter((t) => !t.thisWeek);
  const task = tasks.find((t) => t.id === taskId);
  const areaObj = categoryById(area);
  const dayLabel = (i: number) => `${i === TODAY_IDX ? "Today · " : ""}${fmt.short(WEEK_DATES[i])}`;
  const summary = canLog ? `${areaObj?.name ?? ""}${task ? ` · ${task.title}` : ""} · ${day !== TODAY_IDX ? `${WEEK_DAYS[day]} ` : ""}${hm(start!)}–${hm(end!)} · ${fmtDur(minutes)}` : "";

  const log = () => {
    if (!canLog || start == null || !filed) return false;
    const id = addSession({ day, start, minutes, area, taskId, block: filed.name });
    showToast(`Logged ${fmtDur(minutes)} · ${areaObj?.name ?? ""}${day !== TODAY_IDX ? ` · ${WEEK_DAYS[day]}` : ""}`, { label: "Undo", run: () => removeSession(id) });
    return true;
  };

  const legend = "text-[14px] font-medium mb-[12px]";
  const timeInput = (bad: boolean): React.CSSProperties => ({ ...inputStyle, width: 96, fontFamily: MONO, textAlign: "center", borderColor: bad ? C.warning : C.borderStrong });
  const form = (
    <form onSubmit={(e) => { e.preventDefault(); if (log()) onLogged(); }} className="flex flex-col gap-[24px]" style={{ fontFamily: FONT }}>
      <button type="submit" className="sr-only" tabIndex={-1} aria-hidden />{/* Enter in a field logs */}
      {/* What */}
      <fieldset className="border-0 p-0 m-0 min-w-0 flex flex-col gap-[12px]">
        <legend className={legend} style={{ color: C.text }}>What did you work on?</legend>
        <div role="group" aria-label="Area" className="flex gap-[8px] flex-wrap">
          {areas.map((c) => <Chip key={c.id} selected={area === c.id} onClick={() => setArea(c.id)} color={c.color} dot>{c.name}</Chip>)}
        </div>
        <Field label={`Task in ${areaObj?.name ?? "this area"} (optional)`}>
          <select data-log-task style={inputStyle} value={taskId ?? ""} onChange={(e) => setTaskId(e.target.value ? Number(e.target.value) : undefined)}>
            <option value="">{open.length ? "No task — count it toward the area" : `No open tasks in ${areaObj?.name ?? "this area"}`}</option>
            {planned.length > 0 && <optgroup label="This week">{planned.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>}
            {unplanned.length > 0 && <optgroup label="Not this week">{unplanned.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>}
          </select>
        </Field>
      </fieldset>

      {/* When */}
      <fieldset className="border-0 p-0 m-0 min-w-0 flex flex-col gap-[12px]">
        <legend className={legend} style={{ color: C.text }}>When?</legend>
        <div>
          <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>Day · {WEEK_LABEL} · week {WEEK_NUMBER}</p>
          <div role="group" aria-label="Day" data-log-day className="grid grid-cols-7 gap-[4px] max-w-[392px]">
            {WEEK_DAYS.map((d, i) => {
              const sel = day === i, ahead = i > TODAY_IDX;
              return (
                <button key={d} type="button" aria-pressed={sel} disabled={ahead} onClick={() => setDay(i)} title={ahead ? "Ahead — nothing to log yet" : undefined}
                  aria-label={`${dayLabel(i)}${ahead ? ", ahead" : ""}`}
                  className="h-[52px] rounded-[10px] flex flex-col items-center justify-center gap-[2px] transition-colors hover:enabled:bg-[var(--mq-hover)] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ background: sel ? tint(C.primaryDark, 12) : "transparent", border: `1px solid ${sel ? tint(C.primaryDark, 50) : i === TODAY_IDX ? C.borderStrong : "transparent"}`, color: sel ? C.primaryDark : C.text, fontFamily: FONT }}>
                  <span className="text-[11px]" style={{ color: sel ? C.primaryDark : C.hint }}>{d.slice(0, 2)}</span>
                  <span className="text-[15px] font-medium leading-none">{WEEK_DATES[i].getDate()}</span>
                </button>
              );
            })}
          </div>
        </div>
        <Group label="How long?">
          <div className="flex gap-[8px] flex-wrap">
            {LOG_DURS.map((d) => {
              const late = start != null && start + d > latest;
              return <Chip key={d} selected={!custom && minutes === d} disabled={start == null || start + d >= 1440 || late} onClick={() => pickLength(d)}
                title={late ? `Would end after now (${NOW_TIME})` : start != null ? `${hm(start)}–${hm(start + d)}` : undefined}>{fmtDur(d)}</Chip>;
            })}
            <Chip selected={custom} onClick={() => { setCustom(true); setTouched(true); }} dashed>Custom</Chip>
          </div>
        </Group>
        {custom && (
          <div data-log-custom className="flex flex-wrap items-center gap-x-[10px] gap-y-[8px]">
            <label className="flex flex-col"><span className="sr-only">Start time</span>
              <input data-autofocus style={timeInput(start == null || !!overlap)} inputMode="numeric" value={startT} onChange={(e) => setStart(e.target.value)} onBlur={tidy}
                aria-invalid={start == null} aria-describedby="log-time-msg" placeholder="HH:MM" />
            </label>
            <span aria-hidden style={{ color: C.hint }}>–</span>
            <label className="flex flex-col"><span className="sr-only">End time</span>
              <input style={timeInput(end == null || (start != null && end <= start) || (end != null && end > latest))} inputMode="numeric" value={endT} onChange={(e) => setEnd(e.target.value)} onBlur={tidy}
                aria-invalid={end == null || (start != null && end <= start)} aria-describedby="log-time-msg" placeholder="HH:MM" />
            </label>
            <span data-log-length className="text-[15px] font-medium ml-[4px]" style={{ color: minutes ? C.text : C.hint }}>{minutes ? fmtDur(minutes) : "—"}</span>
          </div>
        )}
        <div id="log-time-msg" role="status" className="min-h-[20px] text-[12px] flex flex-wrap items-center gap-x-[10px] gap-y-[4px]">
          {problem ? (
            <>
              <span style={{ color: C.warning, fontWeight: 500 }}>{problem.text}</span>
              {problem.fix && <button type="button" onClick={problem.fix.run} className="underline underline-offset-2 font-medium rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ color: C.primaryDark }}>{problem.fix.label}</button>}
            </>
          ) : (
            <span style={{ color: C.hint }}>
              {!custom && start != null && end != null && <span className="font-medium" style={{ color: C.text, fontFamily: MONO }}>{hm(start)}–{hm(end)}</span>}
              {!custom && fit ? " · " : ""}{fit}
            </span>
          )}
        </div>
      </fieldset>
    </form>
  );
  return { form, canLog, log, summary };
}

/** Footer for both log dialogs: what will be saved, then Cancel / Log it. */
function LogFoot({ summary, canLog, onCancel, onLog }: { summary: string; canLog: boolean; onCancel: () => void; onLog: () => void }) {
  return (
    <>
      <span data-log-summary className="text-[12px] mr-auto min-w-0 flex-1 truncate" style={{ color: C.muted }} title={summary}>{summary}</span>
      <OutlineBtn sm onClick={onCancel}>Cancel</OutlineBtn>
      <PrimaryBtn sm disabled={!canLog} onClick={onLog}>Log it</PrimaryBtn>
    </>
  );
}

/** A block of today: log work done in it. Whether the block is focus time or rest is a daily
 *  setting (Settings → Your day), so it sits on one quiet line — or leads, before the block starts. */
export function BlockDialog({ block, onClose }: { block: PrayerBlock; onClose: () => void }) {
  const { blockTypes, setBlockType } = useApp();
  const started = block.startMin <= NOW.minutes;
  const { form, canLog, log, summary } = useLogForm(block, onClose);
  const type = blockTypes[block.name] ?? block.type;
  const plannedId = usePlan()(TODAY_IDX)[block.name];
  const planned = type === "dynamic" ? (plannedId ? `${categoryById(plannedId)?.name} planned` : "focus time") : "rest";
  const blockType = (
    <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[8px]">
      <span className="text-[12px]" style={{ color: C.hint }}>{block.label} every day</span>
      <Segmented<BlockType> small label="Use this time for" value={type} onChange={(t) => setBlockType(block.name, t)} options={TYPE_OPTS} />
      <span className="text-[12px]" style={{ color: C.hint }}>Also in Settings → Your day</span>
    </div>
  );

  return (
    <Dialog title={started ? `Log work · ${block.label}` : block.label} subtitle={`${block.start}–${block.end} · ${planned}`} width={560} onClose={onClose}
      foot={started ? <LogFoot summary={summary} canLog={canLog} onCancel={onClose} onLog={() => log() && onClose()} /> : undefined}>
      {started ? (
        <div className="flex flex-col gap-[24px]">
          {form}
          <div className="pt-[16px]" style={{ borderTop: `1px solid ${C.border}` }}>{blockType}</div>
        </div>
      ) : (
        <div className="flex flex-col gap-[12px]" style={{ fontFamily: FONT }}>
          <p className="text-[14px]" style={{ color: C.text }}>This block starts at <T t={block.startMin} />. You can log work in it once it has started.</p>
          {blockType}
        </div>
      )}
    </Dialog>
  );
}

/** Week's "Log session": the same form, for any day this week up to now. */
export function LogSessionDialog({ day, onClose }: { day?: number; onClose: () => void }) {
  const { form, canLog, log, summary } = useLogForm(CURRENT_BLOCK, onClose, day);
  return (
    <Dialog title="Log a session" subtitle="Work you did this week but didn't time" width={560} onClose={onClose}
      foot={<LogFoot summary={summary} canLog={canLog} onCancel={onClose} onLog={() => log() && onClose()} />}>
      {form}
    </Dialog>
  );
}

/** Where a habit stands against its fixed time today. */
function HabitState({ h, quiet }: { h: Habit; quiet?: boolean }) {
  const w = habitTime(h);
  const st = habitStatus(h, w, NOW.minutes);
  const T = ({ t }: { t: number }) => <span style={{ fontFamily: MONO }}>{hm(t)}</span>;
  const [text, warn] =
    st === "upcoming" ? [<>at <T t={w.start} /></>, false]
    : st === "now" ? [<>now · until <T t={w.end} /></>, false]
    : st === "missed" ? [<>Missed <T t={w.start} /> · do it today</>, true]
    : st === "late" ? [<>Done late</>, true]
    : [<>Done</>, false];
  if (quiet && st === "upcoming") return null; // the agenda already shows the time
  return <span className="text-[12px] text-right max-w-[132px]" style={{ color: warn ? C.warning : C.muted, fontWeight: warn ? 500 : 400 }}>{text}</span>;
}

function WrapUpCard({ onNavigate }: { onNavigate: (p: Page) => void }) {
  if (TODAY_IDX !== 6) return null;
  return (
    <div className={`${CARD} flex flex-wrap items-center gap-[12px]`} style={{ fontFamily: FONT, border: `1px solid ${tint(C.primary, 40)}` }}>
      <p className="flex-1 min-w-[180px] text-[15px] font-medium" style={{ color: C.text }}>Your week ends tonight. Two minutes to wrap up.</p>
      <PrimaryBtn sm onClick={() => onNavigate("wrapup")}>Wrap up<ArrowRight aria-hidden className="w-[14px] h-[14px]" /></PrimaryBtn>
    </div>
  );
}



// ── Page ──────────────────────────────────────────────────────────────────────
export function TodayPage({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { openModal } = useApp();
  const [sheet, setSheet] = useState<string | null>(null);
  return (
    <div className={PAGE}>
      <TodayHeader />
      <WrapUpCard onNavigate={onNavigate} />
      {/* desktop: focus + agenda | review, habits, week. Phones: focus, review, habits, agenda, week. */}
      <div className="grid gap-[24px] grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        <div className="contents xl:flex xl:flex-col xl:gap-[24px] xl:min-w-0">
          <div className="order-1 xl:order-none min-w-0"><FocusPanel /></div>
          <div className="order-4 xl:order-none min-w-0"><DayAgenda /></div>
        </div>
        <div className="contents xl:flex xl:flex-col xl:gap-[24px]">
          <div className="order-2 xl:order-none empty:hidden"><EveningReview /></div>
          <div className="order-3 xl:order-none"><HabitsStrip onOpen={setSheet} onAdd={() => openModal({ type: "category", mode: "create", catType: "routine" })} /></div>
          <div className="order-5 xl:order-none"><WeekCard onNavigate={onNavigate} /></div>
        </div>
      </div>
      {sheet && <HabitSheet habitId={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}
