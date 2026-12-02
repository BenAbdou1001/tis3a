// wrapup.tsx — the week wrap-up (Recap → Carry over → Next week) and PlanStep,
// the goal + goal tasks + points form shared with the first run.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plus, X, CheckCircle } from "lucide-react";
import { C, MONO, SWATCHES, CARD, PAGE, PageHeader, CardTitle, tint, Segmented, Stepper, CheckToggle, PrimaryBtn, OutlineBtn, GhostBtn, IconButton } from "./ui";
import type { Page } from "./ui";
import { useApp, Field, inputStyle } from "./features";
import type { ScheduleMode } from "./features";
import { TODAY_BLOCKS, WEEK_DAYS, WEEK_NUMBER, NEXT_WEEK_LABEL, CATEGORIES, categoryById, dynamicCats } from "./data";
import { areaMinutes, plannedHours, priorityGap, goalProgress, goalInsight, totalPoints, allocateBlocks } from "./model";
import type { Goal, Points, GoalVerdict } from "./model";
import { goalCopy } from "./today";

const FONT = "'Poppins',sans-serif";
const card = CARD;
const H2 = ({ children }: { children: string }) => <CardTitle title={children} />;

// ── PlanStep ──────────────────────────────────────────────────────────────────
interface Draft { key: string; name: string; color: string }
const MAX_GOAL_TASKS = 5;

/** Goal, goal tasks, points per area and a schedule preview. Applies goal, goal-task flags,
 *  new areas and points to app state, then calls onDone with what it applied. */
export function PlanStep({ mode, onDone }: { mode: "first" | "next"; onDone: (r: { goal: Goal; points: Points }) => void }) {
  const { points: current, tasks, addTask, updateTask, addArea, setGoal, setPoints, blockTypes, scheduleMode, setScheduleMode } = useApp();
  const [arrange, setArrange] = useState<ScheduleMode>(scheduleMode);
  const areas = dynamicCats();
  const [text, setText] = useState("");
  const [taskIds, setTaskIds] = useState<number[]>([]);
  const [newTask, setNewTask] = useState("");
  const [pts, setPts] = useState<Points>(() => Object.fromEntries(areas.map((c) => [c.id, mode === "next" ? current[c.id] ?? 0 : 0])));
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const lastDraft = useRef<HTMLInputElement>(null);
  const draftCount = drafts.length;
  useEffect(() => { if (draftCount) lastDraft.current?.focus(); }, [draftCount]);

  const total = totalPoints(pts);
  const rows = [...areas.map((c) => ({ key: c.id, name: c.name, color: c.color, draft: false })), ...drafts.map((d) => ({ ...d, draft: true }))];
  const unnamed = drafts.some((d) => !d.name.trim());
  const ready = text.trim().length >= 10 && total === 9 && !unnamed;
  const adjust = (k: string, d: number) => setPts((p) => {
    const v = (p[k] ?? 0) + d;
    if (v < 0 || totalPoints(p) + d > 9) return p;
    return { ...p, [k]: v };
  });
  const addDraft = () => {
    const used = new Set([...CATEGORIES.map((c) => c.color), ...drafts.map((d) => d.color)]);
    const color = (SWATCHES.find((s) => !used.has(s.hex)) ?? SWATCHES[(CATEGORIES.length + drafts.length) % SWATCHES.length]).hex;
    setDrafts((ds) => [...ds, { key: `draft-${ds.length + 1}`, name: "", color }]);
  };
  const pickable = tasks.filter((t) => t.thisWeek && !t.done && !taskIds.includes(t.id));
  const topArea = () => Object.entries(pts).filter(([k]) => !k.startsWith("draft-")).sort((a, b) => b[1] - a[1])[0]?.[0] ?? areas[0]?.id ?? "";
  const createTask = () => {
    if (!newTask.trim()) return;
    const t = addTask({ title: newTask.trim(), area: topArea(), thisWeek: true, goal: true, done: false });
    setTaskIds((ids) => [...ids, t.id]);
    setNewTask("");
  };

  const finish = () => {
    const next: Points = {};
    for (const c of areas) next[c.id] = pts[c.id] ?? 0;
    for (const d of drafts) next[addArea(d.name.trim()).id] = pts[d.key] ?? 0;
    const goal = { text: text.trim(), taskIds };
    for (const t of tasks) {
      const isGoal = taskIds.includes(t.id);
      if (isGoal !== t.goal || (isGoal && !t.thisWeek)) updateTask(t.id, { goal: isGoal, ...(isGoal ? { thisWeek: true } : {}) });
    }
    setGoal(goal);
    setPoints(next);
    setScheduleMode(arrange);
    onDone({ goal, points: next });
  };

  // read-only preview: the same allocation Today and Week use, from these points
  const focusBlocks = TODAY_BLOCKS.filter((b) => (blockTypes[b.name] ?? b.type) === "dynamic");
  const preview = allocateBlocks(focusBlocks, pts);

  return (
    <div className="flex flex-col gap-[24px]" style={{ fontFamily: FONT }}>
      <section className={card}>
        <H2>Goal</H2>
        <Field label="Goal">
          <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 72, lineHeight: 1.5 }} rows={2} maxLength={200} value={text}
            onChange={(e) => setText(e.target.value)} placeholder="What do you want to have achieved by the end of the week?" />
        </Field>
        <p className="text-[12px] mt-[6px]" style={{ color: text.trim().length >= 10 ? C.hint : C.warning }}>
          {text.trim().length >= 10 ? `${text.trim().length}/200` : "At least 10 characters"}
        </p>

        <p className="text-[14px] font-medium mt-[16px]" style={{ color: C.text }}>Goal tasks</p>
        <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>Up to {MAX_GOAL_TASKS}. When they're all done, the goal is done.</p>
        {taskIds.length > 0 && (
          <ul className="flex flex-col gap-[4px] mb-[8px]">
            {taskIds.map((id) => {
              const t = tasks.find((x) => x.id === id);
              return (
                <li key={id} className="flex items-center gap-[8px] pl-[12px] rounded-[10px]" style={{ background: C.bg, border: `1px solid ${C.border}` }}>
                  <span aria-hidden className="size-[8px] rounded-full shrink-0" style={{ background: categoryById(t?.area ?? "")?.color }} />
                  <span className="flex-1 min-w-0 text-[13px] py-[8px]" style={{ color: C.text }}>{t?.title}</span>
                  <IconButton label={`Remove "${t?.title}" from goal`} onClick={() => setTaskIds((ids) => ids.filter((x) => x !== id))}><X className="w-[14px] h-[14px]" /></IconButton>
                </li>
              );
            })}
          </ul>
        )}
        {taskIds.length < MAX_GOAL_TASKS && (
          <div className="flex flex-col gap-[8px]">
            {pickable.length > 0 && (
              <Field label="Add a task from this week">
                <select style={inputStyle} value="" onChange={(e) => e.target.value && setTaskIds((ids) => [...ids, Number(e.target.value)])}>
                  <option value="">Choose a task…</option>
                  {pickable.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </Field>
            )}
            <div className="flex gap-[8px]">
              <input aria-label="New goal task" style={inputStyle} placeholder="…or write a new one" value={newTask}
                onChange={(e) => setNewTask(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createTask()} />
              <OutlineBtn sm onClick={createTask}><Plus aria-hidden className="w-[13px] h-[13px]" />Add</OutlineBtn>
            </div>
          </div>
        )}
      </section>

      <section className={card}>
        <CardTitle title="Areas" sub="Give your 9 focus points to what matters most this week. Hours follow the points."
          action={<span className="px-[12px] py-[4px] rounded-[10px] text-[13px] font-medium" style={{ background: total === 9 ? tint(C.success, 8) : C.bg, color: total === 9 ? C.success : C.muted }}>{total} / 9 pts</span>} />
        <ul className="flex flex-col gap-[12px]">
          {rows.map((r, i) => {
            const p = pts[r.key] ?? 0;
            return (
              <li key={r.key} className="flex flex-wrap items-center gap-x-[12px] gap-y-[6px]">
                <span aria-hidden className="size-[10px] rounded-full shrink-0" style={{ background: r.color }} />
                <span className="flex-1 min-w-[140px]">
                  {r.draft ? (
                    <input ref={i === rows.length - 1 ? lastDraft : undefined} aria-label="New area name" style={{ ...inputStyle, padding: "7px 12px" }} placeholder="Area name"
                      value={r.name} onChange={(e) => setDrafts((ds) => ds.map((d) => (d.key === r.key ? { ...d, name: e.target.value } : d)))} />
                  ) : (
                    <span className="text-[14px] font-medium" style={{ color: C.text }}>{r.name}</span>
                  )}
                  {mode === "next" && !r.draft && <span className="block text-[11px]" style={{ color: C.hint }}>This week: {current[r.key] ?? 0} pts</span>}
                </span>
                <span className="text-[12px] w-[48px] text-right" style={{ color: C.muted }}>~{plannedHours(p)}h</span>
                <Stepper label={`${r.name.trim() || "New area"} points`} value={p} color={r.color}
                  onDec={() => adjust(r.key, -1)} onInc={() => adjust(r.key, 1)} canDec={p > 0} canInc={total < 9} />
              </li>
            );
          })}
        </ul>
        <div className="mt-[12px]"><GhostBtn sm onClick={addDraft}><Plus aria-hidden className="w-[13px] h-[13px]" />Add area</GhostBtn></div>
      </section>

      <section className={card}>
        <H2>How should the week be arranged?</H2>
        <Segmented<ScheduleMode> label="How should the week be arranged?" value={arrange} onChange={setArrange}
          options={[["auto", "Arrange it for me"], ["hours", "Just my hours"]] as const} />
        <p className="text-[12px] mt-[8px] mb-[16px]" style={{ color: C.hint }}>
          {arrange === "auto" ? "Miqat places your areas into your focus blocks from the points. Today tells you what's next." : "Nothing is placed. You see how many hours each area needs, and pick what to work on each time."}
        </p>
        {arrange === "hours" ? (
          <ul className="flex flex-col gap-[8px]">
            {rows.filter((r) => (pts[r.key] ?? 0) > 0).map((r) => (
              <li key={r.key} className="flex items-center gap-[10px] text-[14px]">
                <span aria-hidden className="size-[8px] rounded-full" style={{ background: r.color }} />
                <span style={{ color: C.text }}>{r.name.trim() || "New area"} · ~{plannedHours(pts[r.key] ?? 0)}h this week</span>
              </li>
            ))}
            {total === 0 && <li className="text-[13px]" style={{ color: C.hint }}>Give your areas points above to see their hours.</li>}
          </ul>
        ) : (
        total === 0 ? <p className="text-[13px]" style={{ color: C.hint }}>Give your areas points above to see the plan.</p> : (
          <div>
            <p className="text-[12px] mb-[8px]" style={{ color: C.muted }}>Every day, your focus blocks go to:</p>
            <ul data-plan-preview className="flex flex-col">
              {focusBlocks.map((b) => {
                const r = rows.find((x) => x.key === preview[b.name]);
                return (
                  <li key={b.name} data-block={b.name} className="flex items-center gap-[12px] min-h-[36px] text-[13px]" style={{ borderTop: `1px solid ${C.border}` }}>
                    <span className="w-[112px] shrink-0" style={{ color: C.muted }}>{b.label}</span>
                    <span className="w-[96px] shrink-0 text-[12px]" style={{ color: C.hint, fontFamily: MONO }}>{b.start}–{b.end}</span>
                    <span className="flex items-center gap-[8px] min-w-0" style={{ color: C.text }}>
                      <span aria-hidden className="size-[8px] rounded-full shrink-0" style={{ background: r?.color }} />
                      <span className="truncate">{r?.name.trim() || "New area"}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="text-[12px] mt-[8px]" style={{ color: C.hint }}>Longer blocks go to the areas with more points. Rest blocks stay free; change them in Settings → Your day.</p>
          </div>
        )
        )}
      </section>

      <div className="flex justify-end">
        <PrimaryBtn disabled={!ready} onClick={finish}>
          <CheckCircle aria-hidden className="w-[15px] h-[15px]" />
          {mode === "next" ? `Start week ${WEEK_NUMBER + 1}` : "Start my week"}
        </PrimaryBtn>
      </div>
    </div>
  );
}

// ── Wrap-up ───────────────────────────────────────────────────────────────────
const STEPS = [["0", "Recap"], ["1", "Carry over"], ["2", "Next week"]] as const;
const VERDICTS = [["achieved", "Achieved"], ["partly", "Partly"], ["not", "Not achieved"]] as const;

export function WrapUpPage({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { points, sessions, goal, tasks, verdict, setVerdict, updateTask, showToast } = useApp();
  const [step, setStep] = useState<"0" | "1" | "2">("0");
  const open = tasks.filter((t) => t.thisWeek && !t.done);
  const [carry, setCarry] = useState<Record<number, boolean>>(() => Object.fromEntries(open.map((t) => [t.id, true])));
  const progress = goalProgress(goal, tasks);
  const insight = goalInsight(progress, verdict);
  const areas = dynamicCats().filter((c) => (points[c.id] ?? 0) > 0 || areaMinutes(sessions, c.id) > 0);

  const done = (r: { goal: Goal }) => {
    for (const t of open) if (!r.goal.taskIds.includes(t.id) && !carry[t.id]) updateTask(t.id, { thisWeek: false });
    setVerdict(null);
    showToast(`Week ${WEEK_NUMBER + 1} planned`);
    onNavigate("today");
  };

  return (
    <div className={`${PAGE} max-w-[720px] w-full mx-auto`} style={{ fontFamily: FONT }}>
      <PageHeader eyebrow={`Then week ${WEEK_NUMBER + 1} · ${NEXT_WEEK_LABEL}`} title={`Wrap up week ${WEEK_NUMBER}`} />
      <Segmented label="Wrap-up step" value={step} onChange={setStep} options={STEPS} />

      {step === "0" && (
        <>
          <section className={card}>
            <H2>Hours against the plan</H2>
            <ul className="flex flex-col gap-[8px]">
              {areas.map((c) => (
                <li key={c.id} className="flex items-center gap-[10px] text-[14px]">
                  <span aria-hidden className="size-[8px] rounded-full" style={{ background: c.color }} />
                  <span className="flex-1" style={{ color: C.text }}>{c.name}</span>
                  <span style={{ color: C.muted }}>{+(areaMinutes(sessions, c.id) / 60).toFixed(1)}h of {plannedHours(points[c.id] ?? 0)}h</span>
                </li>
              ))}
            </ul>
          </section>
          <section className={card}>
            <H2>Priority gap</H2>
            <p className="text-[12px] mb-[10px]" style={{ color: C.hint }}>Share of points you planned vs share of hours you logged.</p>
            <ul className="flex flex-col gap-[6px]">
              {priorityGap(points, sessions).map((g) => (
                <li key={g.area} className="text-[14px]" style={{ color: g.gap === 0 ? C.muted : C.text }}>
                  {categoryById(g.area)?.name ?? g.area}: planned {g.plannedPct}% · got {g.actualPct}%
                </li>
              ))}
            </ul>
          </section>
          <section className={card}>
            <H2>Goal</H2>
            <p className="text-[13px] font-medium" style={{ color: C.muted }}>{goalCopy(progress)}</p>
            <p className="text-[15px] mt-[4px] mb-[16px]" style={{ color: C.text }}>{goal.text}</p>
            <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>Did you achieve the goal?</p>
            <Segmented<GoalVerdict | ""> label="Did you achieve the goal?" value={verdict ?? ""} onChange={(v) => setVerdict(v || null)} options={VERDICTS} />
            {insight && <p role="status" className="text-[13px] mt-[12px] px-[12px] py-[10px] rounded-[10px]" style={{ background: tint(C.warning, 8), color: C.text }}>{insight}</p>}
          </section>
        </>
      )}

      {step === "1" && (
        <section className={card}>
          <H2>Carry over</H2>
          <p className="text-[12px] mb-[12px]" style={{ color: C.hint }}>Unfinished tasks stay planned for next week unless you untick them.</p>
          {open.length === 0 ? <p className="text-[13px]" style={{ color: C.muted }}>Everything planned this week is done.</p> : (
            <ul className="flex flex-col gap-[4px]">
              {open.map((t) => (
                <li key={t.id} className="flex items-center gap-[12px] min-h-[44px]">
                  <CheckToggle checked={!!carry[t.id]} onChange={(v) => setCarry((c) => ({ ...c, [t.id]: v }))} label={`Carry "${t.title}" over`} color={categoryById(t.area)?.color} />
                  <span className="text-[14px]" style={{ color: carry[t.id] ? C.text : C.hint }}>{t.title}</span>
                  <span className="text-[12px] ml-auto" style={{ color: C.hint }}>{categoryById(t.area)?.name}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {step === "2" && <PlanStep mode="next" onDone={done} />}

      <div className="flex justify-between">
        {step !== "0" ? <OutlineBtn onClick={() => setStep(String(Number(step) - 1) as typeof step)}><ArrowLeft aria-hidden className="w-[15px] h-[15px]" />Back</OutlineBtn> : <span />}
        {step !== "2" && <PrimaryBtn onClick={() => setStep(String(Number(step) + 1) as typeof step)}>Next<ArrowRight aria-hidden className="w-[15px] h-[15px]" /></PrimaryBtn>}
      </div>
    </div>
  );
}
