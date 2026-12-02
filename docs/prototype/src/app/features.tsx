// features.tsx — data model, app-wide state (timer / modals / toast / tasks),
// and every modal + drawer that exists in the Miqat design but was missing
// from the prototype. Styled to match the warm Poppins design language in ui.tsx.

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Plus, Check, Trash2, RotateCcw } from "lucide-react";
import { categoryById, dynamicCats, TODAY_BLOCKS, NOW, hm, TODAY_IDX, WEEKLY_TARGET_HOURS,
  SEED_SESSIONS, SEED_POINTS, SEED_GOAL, SEED_HABITS, CURRENT_BLOCK, addArea, updateArea, habitTime, SCENARIO } from "./data";
import type { Category, SubCat } from "./data";
import { C, CAT_COLORS, SWATCHES, PrimaryBtn, OutlineBtn, GhostBtn, Dialog, IconButton, Segmented, Chip, Stepper, CheckToggle } from "./ui";
import type { BlockType } from "./ui";
import { finishSession, timerReadout, applyRebalance, totalMinutes, areaMinutes, plannedHours, allocateBlocks, pointsOnDay } from "./model";
import type { Task, Session, Points, Goal, GoalVerdict, RebalanceEvent, Habit } from "./model";
export type { Task };

const FONT = "'Poppins',sans-serif";

// ── Tasks (app state; categories, blocks and the week live in data.ts) ────────
// The user sets thisWeek / goal / done; "in progress" and "parked" are derived (taskState).
const tk = (id: number, title: string, area: string, sub: string | null, createdAt: string, o: Partial<Task> = {}): Task =>
  ({ id, title, area, sub, createdAt, thisWeek: true, goal: false, done: false, ...o });
export const INITIAL_TASKS: Task[] = [
  tk(1,  "Finalize the onboarding empty state",   "bakeit",  "bakeit-onb",         "Jun 18", { goal: true, description: "First-run screen when a user has no areas yet: one line of copy and the Add area action." }),
  tk(2,  "Wire up live timer state persistence",  "bakeit",  "bakeit-timer",       "Jun 19", { goal: true, description: "Keep a running timer across reloads and tabs." }),
  tk(3,  "Sketch new sign-in artwork",            "bakeit",  "bakeit-mkt",         "Jun 19", { thisWeek: false }),
  tk(4,  "Q3 OKR draft — share with team",        "work",    null,                 "Jun 17"),
  tk(5,  "Sprint planning prep notes",            "work",    null,                 "Jun 19"),
  tk(6,  'Newsletter — "Time, blocks, prayer"',   "content", "content-newsletter", "Jun 13"),
  tk(7,  "Twitter thread on the Miqat method",    "content", "content-twitter",    "Jun 16", { done: true }),
  tk(8,  "Redesign org dashboard",                "orgs",    null,                 "Jun 09"),
  tk(9,  "Record intro video",                    "content", null,                 "Jun 06", { thisWeek: false }),
  tk(10, "Ship the rebalance flow",               "bakeit",  null,                 "Jun 20", { goal: true }),
];

// ── Helpers ───────────────────────────────────────────────────────────────────
export const fmtDur = (mins: number) => {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
};

// ── App-wide state (timer, modals, toast, tasks, sessions, plan, habits) ──────
export interface TimerState {
  running: boolean;
  elapsed: number;          // seconds
  area: string;             // "" when idle
  taskId?: number;
  targetSeconds?: number;   // set by a duration chip → counts down, then shows time over
  display: string;
}
export type Modal =
  | null
  | { type: "rebalance" }
  | { type: "quickAdd" }
  | { type: "category"; mode: "create" | "edit"; initial?: Category | null; catType?: "dynamic" | "routine" }
  | { type: "task"; mode: "create" | "edit"; initial?: Task | null; defaultCategory?: string };

export interface ClosedDay { date: string; sessions: number; hours: string; color: string }
export interface ToastAction { label: string; run: () => void }
/** auto: the app places areas into focus blocks · hours: only hours per area, you pick each session */
export type ScheduleMode = "auto" | "hours";
interface AppApi {
  timer: TimerState;
  startTimer: (o: { area: string; taskId?: number; targetSeconds?: number }) => void;
  pauseTimer: () => void;
  stopTimer: () => void;
  /** The session Stop just saved; the Finish question applies while it has a task. */
  pendingFinish: { taskId?: number; minutes: number; area: string } | null;
  resolveFinish: (done: boolean) => void;
  modal: Modal;
  openModal: (m: Modal) => void;
  closeModal: () => void;
  showToast: (m: string, action?: ToastAction) => void;
  tasks: Task[];
  addTask: (t: Omit<Task, "id" | "createdAt">) => Task;
  updateTask: (id: number, patch: Partial<Task>) => void;
  deleteTask: (id: number) => void;
  sessions: Session[];
  /** Adds a session and returns its id (for Undo). */
  addSession: (s: Omit<Session, "id">) => number;
  removeSession: (id: number) => void;
  points: Points;
  rebalances: RebalanceEvent[];
  rebalance: (next: Points) => boolean;
  setPoints: (next: Points) => void;
  goal: Goal;
  setGoal: (g: Goal) => void;
  verdict: GoalVerdict | null;
  setVerdict: (v: GoalVerdict | null) => void;
  habits: Habit[];
  toggleHabit: (id: string) => void;
  addHabit: (h: Pick<Habit, "id" | "name" | "color" | "block" | "minutes">) => void;
  /** Move a habit to another fixed time (block and/or length). */
  updateHabit: (id: string, patch: Partial<Pick<Habit, "block" | "minutes">>) => void;
  scheduleMode: ScheduleMode;
  setScheduleMode: (m: ScheduleMode) => void;
  /** Creates an area (dynamic category) and re-renders every screen that lists areas. */
  addArea: (name: string) => Category;
  /** Saves an area's name, color and sub-categories; every screen that shows it updates. */
  updateArea: (id: string, patch: Partial<Pick<Category, "name" | "color" | "subs">>) => void;
  blockTypes: Record<string, BlockType>;
  setBlockType: (block: string, t: BlockType) => void;
  // Daily Close (feature 16)
  dailyClose: "flow" | "share" | null;
  openDailyClose: () => void;
  openShare: () => void;
  closeDailyModal: () => void;
  dayClosed: ClosedDay | null;
  closeDay: (d: ClosedDay) => void;
  undoClose: () => void;
}

const Ctx = createContext<AppApi | null>(null);
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside <AppProvider>");
  return v;
};

const IDLE: TimerState = { running: false, elapsed: 0, area: "", display: "00:00:00" };
/** The block a minute of today falls in (sessions are filed under it). */
const blockAt = (min: number) => TODAY_BLOCKS.find((b) => b.startMin <= min && min < b.endMin)?.name ?? CURRENT_BLOCK.name;

/** This week's figures, derived from the session state. */
export function useWeekStats() {
  const { sessions } = useApp();
  const today = sessions.filter((s) => s.day === TODAY_IDX);
  const weekMin = totalMinutes(sessions);
  return {
    sessions, today, weekMin, todayMin: totalMinutes(today),
    daysActive: new Set(sessions.map((s) => s.day)).size,
    targetPct: Math.round((weekMin / 60 / WEEKLY_TARGET_HOURS) * 100),
    hoursLeft: Math.max(0, WEEKLY_TARGET_HOURS - weekMin / 60),
    areaMin: (area: string) => areaMinutes(sessions, area),
    areaCount: (area: string) => sessions.filter((s) => s.area === area).length,
    blockCount: (day: number, block: string) => sessions.filter((s) => s.day === day && s.block === block).length,
  };
}

/** The block plan every screen reads: (day 0=Mon…6=Sun, later = next week) → blockName → areaId.
 *  Empty in "Just my hours". Uses the user's focus blocks and the points that day was planned with. */
export function usePlan() {
  const { points, rebalances, blockTypes, scheduleMode } = useApp();
  const focus = TODAY_BLOCKS.filter((b) => (blockTypes[b.name] ?? b.type) === "dynamic");
  return (day: number): Record<string, string> =>
    scheduleMode === "auto" ? allocateBlocks(focus, pointsOnDay(points, rebalances, day)) : {};
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [timer, setTimer] = useState<TimerState>(IDLE);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<{ message: string; action?: ToastAction } | null>(null);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [sessions, setSessions] = useState<Session[]>(() => SCENARIO === "empty" ? SEED_SESSIONS.filter((s) => s.day !== TODAY_IDX) : SEED_SESSIONS);
  const [points, setPointsState] = useState<Points>(SEED_POINTS);
  const [rebalances, setRebalances] = useState<RebalanceEvent[]>([]);
  const [goal, setGoal] = useState<Goal>(SEED_GOAL);
  const [verdict, setVerdict] = useState<GoalVerdict | null>(null);
  const [habits, setHabits] = useState<Habit[]>(() =>
    SCENARIO ? SEED_HABITS.map((h) => ({ ...h, doneToday: SCENARIO === "complete", doneLate: false })) : SEED_HABITS);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("auto");
  const [blockTypes, setBlockTypes] = useState<Record<string, BlockType>>(() => Object.fromEntries(TODAY_BLOCKS.map((b) => [b.name, b.type])));
  const [, setAreasVersion] = useState(0);
  const [pendingFinish, setPendingFinish] = useState<AppApi["pendingFinish"]>(null);
  const [dailyClose, setDailyClose] = useState<"flow" | "share" | null>(null);
  const [dayClosed, setDayClosed] = useState<ClosedDay | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      setTimer((t) => {
        const next = t.elapsed + 1;
        return { ...t, elapsed: next, display: timerReadout(next, t.targetSeconds).text };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.running]);

  const showToast = (message: string, action?: ToastAction) => {
    setToast({ message, action });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), action ? 5000 : 2400);
  };
  const hideToast = () => { window.clearTimeout(toastTimer.current); setToast(null); };

  const nextSessionId = useRef(Math.max(0, ...SEED_SESSIONS.map((x) => x.id)) + 1); // unique even when Undo re-adds later
  const addSession = (s: Omit<Session, "id">) => { const id = nextSessionId.current++; setSessions((ss) => [...ss, { ...s, id }]); return id; };

  const api: AppApi = {
    timer,
    startTimer: ({ area, taskId, targetSeconds }) => {
      setPendingFinish(null); // starting again answers an open Finish question with "not yet"
      setTimer({ running: true, elapsed: 0, area, taskId, targetSeconds, display: timerReadout(0, targetSeconds).text });
      showToast(`Started session · ${categoryById(area)?.name ?? "Focus"}`);
    },
    pauseTimer: () => setTimer((t) => ({ ...t, running: !t.running })),
    stopTimer: () => {
      const t = timer;
      setTimer(IDLE);
      if (!t.area) return;
      const { save, minutes } = finishSession(t.elapsed);
      const keep = () => {
        const start = Math.max(0, NOW.minutes - minutes);
        addSession({ day: TODAY_IDX, start, minutes, area: t.area, taskId: t.taskId, block: blockAt(start) });
        setPendingFinish({ taskId: t.taskId, minutes, area: t.area });
      };
      if (save) keep();
      else showToast("Under 5 minutes — not saved", { label: "Undo", run: keep });
    },
    pendingFinish,
    resolveFinish: (done) => {
      if (done && pendingFinish?.taskId != null) setTasks((ts) => ts.map((x) => (x.id === pendingFinish.taskId ? { ...x, done: true } : x)));
      setPendingFinish(null);
    },
    modal,
    openModal: setModal,
    closeModal: () => setModal(null),
    showToast,
    tasks,
    addTask: (t) => {
      const created = { ...t, id: Math.max(0, ...tasks.map((x) => x.id)) + 1, createdAt: "Today" };
      setTasks((ts) => [created, ...ts]);
      return created;
    },
    updateTask: (id, patch) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t))),
    deleteTask: (id) => setTasks((ts) => ts.filter((t) => t.id !== id)),
    sessions,
    addSession,
    removeSession: (id) => setSessions((ss) => ss.filter((s) => s.id !== id)),
    points,
    rebalances,
    rebalance: (next) => {
      const r = applyRebalance(points, next, { day: TODAY_IDX, minutes: NOW.minutes });
      if (r.ok && r.event) { setPointsState(r.event.after); setRebalances((rs) => [...rs, r.event!]); }
      return r.ok;
    },
    setPoints: setPointsState,
    goal, setGoal, verdict, setVerdict,
    habits,
    toggleHabit: (id) => setHabits((hs) => hs.map((h) => {
      if (h.id !== id) return h;
      const streak = Math.max(0, h.streak + (h.doneToday ? -1 : 1)); // a late check-off still extends the streak
      const doneLate = !h.doneToday && NOW.minutes >= habitTime(h).end;  // …but is recorded as late
      return { ...h, doneToday: !h.doneToday, doneLate, streak, best: Math.max(h.best, streak) };
    })),
    addHabit: (h) => setHabits((hs) => [...hs, {
      ...h, streak: 0, best: 0, consistency: 0, seed: hs.length + 1,
      history: Array(7).fill(null), late: Array(7).fill(false), recent: [], lastWeek: [], doneToday: false, doneLate: false,
    }]),
    updateHabit: (id, patch) => setHabits((hs) => hs.map((h) => (h.id === id ? { ...h, ...patch } : h))),
    scheduleMode, setScheduleMode,
    addArea: (name) => { const c = addArea(name); setAreasVersion((v) => v + 1); return c; },
    updateArea: (id, patch) => { updateArea(id, patch); setAreasVersion((v) => v + 1); },
    blockTypes,
    setBlockType: (block, t) => setBlockTypes((bt) => ({ ...bt, [block]: t })),
    dailyClose,
    openDailyClose: () => setDailyClose("flow"),
    openShare: () => setDailyClose("share"),
    closeDailyModal: () => setDailyClose(null),
    dayClosed,
    closeDay: (d) => { setDayClosed(d); },
    undoClose: () => { setDayClosed(null); showToast("Reopened today"); },
  };

  return (
    <Ctx.Provider value={api}>
      {children}
      <ModalHost />
      {toast && <Toast message={toast.message} action={toast.action} onDone={hideToast} />}
    </Ctx.Provider>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
// While a modal <dialog> is open everything outside it is inert (hidden from
// hit-testing and screen readers), so the toast portals into the open dialog,
// or <body> when none is — always visible and always announced.
function Toast({ message, action, onDone }: { message: string; action?: ToastAction; onDone: () => void }) {
  const { modal, dailyClose } = useApp();
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => { setHost(document.querySelector("dialog[open]") ?? document.body); }, [message, modal, dailyClose]);
  if (!host) return null;
  return createPortal(
    <div
      role="status"
      className="fixed left-1/2 bottom-[24px] -translate-x-1/2 px-[16px] py-[10px] rounded-[12px] text-[13px] font-medium z-[400] flex items-center gap-[8px]"
      style={{ background: C.text, color: C.bg, fontFamily: FONT, boxShadow: "0 8px 24px rgba(0,0,0,0.25)" }}
    >
      {!action && <Check aria-hidden className="w-[14px] h-[14px]" />}
      {message}
      {action && (
        <button type="button" onClick={() => { onDone(); action.run(); }}
          className="relative ml-[4px] h-[28px] px-[10px] rounded-[8px] font-medium underline underline-offset-2 after:absolute after:-inset-[8px] focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ color: C.bg }}>
          {action.label}
        </button>
      )}
    </div>,
    host,
  );
}

// ── Form chrome ───────────────────────────────────────────────────────────────
const CAPTION = "block text-[12px] mb-[8px]";
/** Text field with a real <label> (wrapping = implicit association, no ids needed). */
export const Field = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
  <label className={`block ${className ?? ""}`} style={{ fontFamily: FONT }}>
    <span className={CAPTION} style={{ color: C.hint, fontWeight: 400 }}>{label}</span>
    {children}
  </label>
);
/** Group of chips/toggles — fieldset + legend so the group has a name. */
export const Group = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <fieldset className="border-0 p-0 m-0 min-w-0">
    <legend className={CAPTION} style={{ color: C.hint, fontFamily: FONT }}>{label}</legend>
    {children}
  </fieldset>
);
const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className={CAPTION} style={{ color: C.hint, fontFamily: FONT }}>{children}</p>
);

// No `outline: none` — the global :focus-visible ring must show on fields.
export const inputStyle: React.CSSProperties = {
  background: C.bg, border: `1px solid ${C.borderStrong}`, color: C.text, fontFamily: FONT,
  borderRadius: 12, padding: "11px 14px", fontSize: 14, width: "100%",
};

// ── ModalHost — renders the active modal from context ─────────────────────────
function ModalHost() {
  const { modal } = useApp();
  if (!modal) return null;
  switch (modal.type) {
    case "rebalance":   return <RebalanceDrawer />;
    case "quickAdd":
    case "task":        return <TaskEditorModal />;
    case "category":    return <CategoryEditorModal />;
    default:            return null;
  }
}

// ── Rebalance drawer ──────────────────────────────────────────────────────────
function RebalanceDrawer() {
  const { closeModal, showToast, points: current, rebalance } = useApp();
  const { sessions: weekSessions, hoursLeft } = useWeekStats();
  const [points, setPoints] = useState<Points>(() => ({ ...current }));
  const total = Object.values(points).reduce((a, b) => a + b, 0);
  const changed = dynamicCats().some((c) => (points[c.id] ?? 0) !== (current[c.id] ?? 0));
  const adjust = (id: string, d: number) =>
    setPoints((p) => {
      const v = Math.max(0, Math.min(9, (p[id] || 0) + d));
      const others = Object.entries(p).filter(([k]) => k !== id).reduce((a, [, vv]) => a + vv, 0);
      if (others + v > 9) return p;
      return { ...p, [id]: v };
    });
  const apply = () => { if (rebalance(points)) { closeModal(); showToast("Rebalanced · today → Sun"); } };

  return (
    <Dialog side="right" width={440} onClose={closeModal} dirty={changed}
      icon={<RotateCcw aria-hidden className="w-[16px] h-[16px]" style={{ color: C.primaryDark }} />}
      title="Rebalance · today → Sun"
      foot={
        <>
          <span className="text-[12px] mr-auto" style={{ color: total === 9 ? C.success : C.warning }}>{total} / 9 pts</span>
          <OutlineBtn sm onClick={closeModal}>Cancel</OutlineBtn>
          <PrimaryBtn sm disabled={total !== 9 || !changed} onClick={apply}>Apply rebalance</PrimaryBtn>
        </>
      }
    >
      <div className="flex flex-col gap-[16px]">
        <div className="rounded-[12px] p-[16px]" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <Eyebrow>Already done — kept as it is</Eyebrow>
          <div className="flex gap-[20px] mt-[8px]">
            {[[String(weekSessions.length), "sessions logged", C.success], [`${+hoursLeft.toFixed(1)}h`, "of target left", C.primaryDark]].map(([v, l, col]) => (
              <div key={l}>
                <div className="text-[24px] font-medium" style={{ color: col }}>{v}</div>
                <div className="text-[12px]" style={{ color: C.hint }}>{l}</div>
              </div>
            ))}
          </div>
        </div>

        <Eyebrow>Points for the rest of the week</Eyebrow>
        <div className="flex flex-col gap-[8px]">
          {dynamicCats().map((c) => {
            const p = points[c.id] || 0;
            return (
              <div key={c.id} className="rounded-[12px] p-[12px]" style={{ background: C.card, border: `1px solid ${C.border}` }}>
                <div className="flex flex-wrap items-center gap-[10px]">
                  <span aria-hidden className="size-[10px] rounded-full" style={{ background: c.color }} />
                  <span className="text-[13px] font-medium flex-1" style={{ color: C.text }}>{c.name}</span>
                  <span className="text-[12px]" style={{ color: C.hint }}>{p} pts · ~{plannedHours(p)}h</span>
                  <Stepper label={`${c.name} points`} value={p} color={c.color}
                    onDec={() => adjust(c.id, -1)} onInc={() => adjust(c.id, 1)}
                    canDec={p > 0} canInc={total < 9} />
                </div>
                <p className="text-[12px] mt-[6px]" style={{ color: C.hint }}>was {current[c.id] ?? 0} pts</p>
              </div>
            );
          })}
        </div>
        <p className="text-[12px]" style={{ color: C.muted }}>Points must total 9. The change is kept in this week's history.</p>
      </div>
    </Dialog>
  );
}

// ── Category editor ───────────────────────────────────────────────────────────
function CategoryEditorModal() {
  const { modal, closeModal, showToast, addHabit, habits, addArea: createArea, updateArea: saveArea } = useApp();
  const m = modal as Extract<Modal, { type: "category" }>;
  const seed = m.initial;
  const [name, setName] = useState(seed?.name ?? "");
  const [type, setType] = useState<"dynamic" | "routine">(seed?.type ?? m.catType ?? "dynamic");
  const [color, setColor] = useState(seed?.color ?? CAT_COLORS.bakeit);
  const [subs, setSubs] = useState<SubCat[]>(seed?.subs ?? []);
  const [block, setBlock] = useState(seed?.block ?? "after_fajr");
  const [minutes, setMinutes] = useState(30);
  const [newSub, setNewSub] = useState("");
  const dirty = name !== (seed?.name ?? "") || color !== (seed?.color ?? CAT_COLORS.bakeit) || subs !== (seed?.subs ?? subs) || newSub.trim() !== "";

  const save = () => {
    if (m.mode === "create" && type === "routine") {
      const base = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "habit";
      addHabit({ id: habits.some((h) => h.id === base) ? `${base}-${habits.length + 1}` : base, name: name.trim(), color, block, minutes });
      showToast(`Added ${name.trim()}`);
    } else {
      const id = m.mode === "create" ? createArea(name.trim()).id : seed?.id;
      if (id) saveArea(id, { name: name.trim(), color, subs: subs.map((x) => ({ ...x, color })) });
      showToast(m.mode === "create" ? `Created ${name.trim()}` : `Saved ${name.trim()}`);
    }
    closeModal();
  };

  const addSub = () => {
    if (!newSub.trim()) return;
    setSubs((s) => [...s, { id: `sub-${Date.now()}`, name: newSub.trim(), color }]);
    setNewSub("");
  };

  return (
    <Dialog onClose={closeModal} width={620} dirty={dirty}
      icon={<span aria-hidden className="size-[14px] rounded-full" style={{ background: color }} />}
      title={m.mode === "create" ? (type === "routine" ? "New habit" : "New area") : `Edit ${seed?.name ?? ""}`}
      foot={
        <>
          {m.mode === "edit" && <GhostBtn sm danger onClick={() => showToast("Archiving areas isn't in this prototype yet")}><Trash2 aria-hidden className="w-[13px] h-[13px]" />Archive</GhostBtn>}
          <div className="ml-auto flex gap-[10px]">
            <OutlineBtn sm onClick={closeModal}>Cancel</OutlineBtn>
            <PrimaryBtn sm disabled={!name.trim()} onClick={save}>
              {m.mode === "edit" ? "Save changes" : type === "routine" ? "Save habit" : "Create area"}
            </PrimaryBtn>
          </div>
        </>
      }
    >
      <div className="flex flex-col gap-[16px]">
        {!m.catType && <div>
          <Eyebrow>Kind</Eyebrow>
          <Segmented label="Kind" value={type} onChange={setType}
            options={[["dynamic", "Area — focus time"], ["routine", "Habit — daily"]] as const} />
          <p className="text-[12px] mt-[8px]" style={{ color: C.hint }}>
            {type === "dynamic" ? "Gets focus time from your 9 weekly points." : "Done once a day around a prayer. Tracked as a streak."}
          </p>
        </div>}

        <Field label="Name">
          <input data-autofocus style={{ ...inputStyle, fontSize: 16 }} value={name} onChange={(e) => setName(e.target.value)} placeholder={type === "dynamic" ? "e.g. Bakeit" : "e.g. Quran reading"} />
        </Field>

        <Group label="Color">
          <div className="flex gap-[8px] flex-wrap">
            {SWATCHES.map((o) => (
              <button key={o.key} type="button" onClick={() => setColor(o.hex)} aria-label={o.label} aria-pressed={color === o.hex} title={o.label}
                className="size-[40px] rounded-full relative flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ background: o.hex, boxShadow: color === o.hex ? `0 0 0 2px ${C.card}, 0 0 0 4px ${C.text}` : "none" }}>
                {color === o.hex && <Check aria-hidden className="w-[14px] h-[14px]" style={{ color: C.onFill }} />}
              </button>
            ))}
          </div>
          <p className="text-[12px] mt-[8px]" style={{ color: C.hint }}>Pick from 8 calibrated swatches. All read cleanly on the session grid.</p>
        </Group>

        {type === "routine" && <HabitTimeFields block={block} minutes={minutes} onBlock={setBlock} onMinutes={setMinutes} />}

        {type === "dynamic" && (
          <div>
            <div className="flex items-center justify-between mb-[8px]">
              <p className="text-[12px]" style={{ color: C.hint }}>Sub-categories</p>
              <span className="text-[12px]" style={{ color: C.hint }}>Optional · {subs.length}</span>
            </div>
            {subs.length === 0 ? (
              <div className="rounded-[10px] p-[16px] text-center" style={{ background: C.bg }}>
                <p className="text-[13px]" style={{ color: C.muted }}>No sub-categories yet</p>
                <p className="text-[12px] mt-[8px]" style={{ color: C.hint }}>Useful when one category covers multiple projects (e.g. Bakeit → Onboarding, Live timer, Marketing)</p>
              </div>
            ) : (
              <div className="flex flex-col gap-[8px] mb-[8px]">
                {subs.map((s, i) => (
                  <div key={s.id} className="flex items-center gap-[10px] pl-[12px] pr-[4px] py-[4px] rounded-[8px]" style={{ background: C.bg, border: `1px solid ${C.border}` }}>
                    <span aria-hidden className="size-[14px] rounded-full" style={{ background: s.color }} />
                    <input aria-label={`Sub-category ${i + 1} name`} value={s.name} onChange={(e) => setSubs((ss) => ss.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      className="flex-1 bg-transparent text-[13px] font-medium py-[6px] rounded-[4px]" style={{ color: C.text, fontFamily: FONT }} />
                    <IconButton label={`Remove ${s.name}`} onClick={() => setSubs((ss) => ss.filter((_, j) => j !== i))} color={C.hint}>
                      <X className="w-[14px] h-[14px]" />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-[8px] mt-[8px]">
              <input aria-label="New sub-category name" style={inputStyle} placeholder="Add a sub-category…" value={newSub} onChange={(e) => setNewSub(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSub()} />
              <OutlineBtn sm onClick={addSub}><Plus aria-hidden className="w-[13px] h-[13px]" />Add</OutlineBtn>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

// ── Habit time (When + Length), shared by the habit editor and Settings → Your day ──
export const HABIT_LENGTHS = [30, 60, 90];
export function HabitTimeFields({ block, minutes, onBlock, onMinutes }: { block: string; minutes: number; onBlock: (b: string) => void; onMinutes: (m: number) => void }) {
  const w = habitTime({ block, minutes });
  return (
    <div className="flex flex-col gap-[16px]">
      <Field label="When">
        <select style={inputStyle} value={block} onChange={(e) => onBlock(e.target.value)}>
          {TODAY_BLOCKS.map((b) => <option key={b.name} value={b.name}>{b.label} · {b.start}–{b.end}</option>)}
        </select>
      </Field>
      <Group label="Length">
        <div className="flex gap-[8px] flex-wrap">
          {HABIT_LENGTHS.map((m) => <Chip key={m} selected={minutes === m} onClick={() => onMinutes(m)}>{fmtDur(m)}</Chip>)}
        </div>
      </Group>
      <p className="text-[12px]" style={{ color: C.hint }}>Every day at {hm(w.start)}–{hm(w.end)}. Same time daily is what makes it stick; if you miss it, you can still do it later that day.</p>
    </div>
  );
}

// ── Task editor ───────────────────────────────────────────────────────────────
function TaskEditorModal() {
  const { modal, closeModal, addTask, updateTask, deleteTask, showToast, goal, setGoal } = useApp();
  const m = modal as Extract<Modal, { type: "task" | "quickAdd" }>;
  const isQuick = m.type === "quickAdd";
  const mode = isQuick ? "create" : (m as any).mode ?? "create";
  const initial: Task | null = isQuick ? null : (m as any).initial ?? null;

  const [title, setTitle] = useState(initial?.title ?? "");
  const [desc, setDesc] = useState(initial?.description ?? "");
  const [cat, setCat] = useState(initial?.area ?? (m as any).defaultCategory ?? "bakeit");
  const [sub, setSub] = useState<string | null>(initial?.sub ?? null);
  const [thisWeek, setThisWeek] = useState(initial?.thisWeek ?? true);
  const wasGoal = !!initial && goal.taskIds.includes(initial.id);
  const [inGoal, setInGoal] = useState(wasGoal);
  const goalFull = !wasGoal && goal.taskIds.length >= 5;
  const dirty = title !== (initial?.title ?? "") || desc !== (initial?.description ?? "") || thisWeek !== (initial?.thisWeek ?? true) || inGoal !== wasGoal;

  const catObj = categoryById(cat);
  const subs = catObj?.subs ?? [];
  useEffect(() => { if (sub && !subs.find((s) => s.id === sub)) setSub(null); }, [cat]); // eslint-disable-line

  const save = () => {
    let id = initial?.id;
    if (mode === "create") { id = addTask({ title, description: desc, area: cat, sub, thisWeek: thisWeek || inGoal, goal: inGoal, done: false }).id; showToast(`Task added to ${catObj?.name ?? ""}`); }
    else if (initial) { updateTask(initial.id, { title, description: desc, area: cat, sub, thisWeek: thisWeek || inGoal, goal: inGoal }); showToast("Task updated"); }
    // the goal's definition of done is its task list
    if (id != null && inGoal !== wasGoal) setGoal({ ...goal, taskIds: inGoal ? [...goal.taskIds, id] : goal.taskIds.filter((x) => x !== id) });
    closeModal();
  };

  return (
    <Dialog onClose={closeModal} width={560} dirty={dirty}
      icon={catObj ? <span aria-hidden className="size-[11px] rounded-full" style={{ background: catObj.color }} /> : <Plus aria-hidden className="w-[16px] h-[16px]" style={{ color: C.primaryDark }} />}
      title={mode === "create" ? "New task" : "Edit task"}
      foot={
        <>
          {mode === "edit" && initial && <GhostBtn sm danger onClick={() => { deleteTask(initial.id); closeModal(); showToast("Task deleted"); }}><Trash2 aria-hidden className="w-[13px] h-[13px]" />Delete task</GhostBtn>}
          <div className="ml-auto flex gap-[10px]">
            <OutlineBtn sm onClick={closeModal}>Cancel</OutlineBtn>
            <PrimaryBtn sm disabled={!title.trim()} onClick={save}>{mode === "create" ? "Create task" : "Save changes"}</PrimaryBtn>
          </div>
        </>
      }
    >
      <div className="flex flex-col gap-[16px]">
        <Field label="Title">
          <input data-autofocus style={{ ...inputStyle, fontSize: 16 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs doing?" />
        </Field>
        <Field label="Description (optional)">
          <textarea style={{ ...inputStyle, resize: "vertical", lineHeight: 1.55, minHeight: 72 }} rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Notes, context, links…" />
        </Field>
        <Group label="Category">
          <div className="flex gap-[8px] flex-wrap">
            {dynamicCats().map((c) => (
              <Chip key={c.id} selected={cat === c.id} onClick={() => setCat(c.id)} color={c.color} dot>{c.name}</Chip>
            ))}
          </div>
        </Group>
        <div className="flex flex-col gap-[4px]">
          {([["This week", thisWeek, setThisWeek, "Planned for this week"], ["Part of the goal", inGoal, setInGoal, goalFull ? "The goal already has 5 tasks" : "Counts toward this week's goal"]] as const).map(([label, on, set, hint]) => (
            <div key={label} className="flex items-center gap-[12px] min-h-[44px]">
              <CheckToggle checked={on} onChange={(v) => { if (!(label === "Part of the goal" && v && goalFull)) set(v); }} label={label} />
              <span className="text-[14px]" style={{ color: C.text }}>{label}</span>
              <span className="text-[12px]" style={{ color: C.hint }}>{hint}</span>
            </div>
          ))}
        </div>
        {subs.length > 0 && (
          <Group label="Sub-category (optional)">
            <div className="flex gap-[8px] flex-wrap">
              <Chip selected={!sub} onClick={() => setSub(null)} color={C.muted} dashed>None</Chip>
              {subs.map((s) => (
                <Chip key={s.id} selected={sub === s.id} onClick={() => setSub(s.id)} color={s.color} dot>{s.name}</Chip>
              ))}
            </div>
          </Group>
        )}
      </div>
    </Dialog>
  );
}

