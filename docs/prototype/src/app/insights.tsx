// insights.tsx — Insights: did the week go the way it was planned, and what patterns show?
// Presentation only. Every figure is derived (insights-model.ts) from the same app state
// Today and Week read: sessions, points + rebalances, goal, tasks, habits. Nothing is stored here.
import { useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { C, CARD, PAGE, CardTitle, tint, Segmented, Badge } from "./ui";
import { useApp } from "./features";
import { NOW, PRAYERS, TODAY_IDX, WEEK_DATES, WEEKLY_TARGET_HOURS, addDays, fmt, fmtHours, categoryById, dynamicCats } from "./data";
import { prayerTimesFor } from "./model";
import type { Session } from "./model";
import { coverage, previousSpan, focusStats, plannedMinutes, prayerPeriods, habitStats, habitDaily, observations, spanDays, clip } from "./insights-model";
import type { Span } from "./insights-model";

const FONT = "'Poppins',sans-serif";
type Period = "week" | "last" | "30d" | "custom";

const dateOf = (d: number) => addDays(WEEK_DATES[0], d);
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayOfIso = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Math.round((new Date(y, m - 1, d).getTime() - WEEK_DATES[0].getTime()) / 86400000); };
const rangeLabel = (s: Span) => s.from === s.to ? fmt.dayMonth(dateOf(s.from)) : `${fmt.dayMonth(dateOf(s.from))} – ${fmt.dayMonth(dateOf(s.to))}`;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const prayersFor = (day: number) => prayerTimesFor(PRAYERS, day - TODAY_IDX);
const hatch = (col: string) => `repeating-linear-gradient(135deg, ${tint(col, 30)} 0 3px, ${tint(col, 10)} 3px 6px)`;

function spanFor(p: Period, custom: { from: string; to: string }): Span {
  if (p === "week") return { from: 0, to: 6 };
  if (p === "last") return { from: -7, to: -1 };
  if (p === "30d") return { from: TODAY_IDX - 29, to: TODAY_IDX };
  const a = dayOfIso(custom.from), b = dayOfIso(custom.to);
  return { from: Math.min(a, b), to: Math.max(a, b) };
}
const PERIOD_TEXT: Record<Period, string> = { week: "this week", last: "last week", "30d": "the last 30 days", custom: "this range" };

/** Everything the sections share, computed once per period. */
function useInsights(period: Period, custom: { from: string; to: string }) {
  const { sessions, points, rebalances, habits, tasks } = useApp();
  const span = spanFor(period, custom);
  const cov = coverage(span, TODAY_IDX);
  const focus = focusStats(sessions, cov.recorded);
  const prevSpan = previousSpan(span, TODAY_IDX);
  const prevCov = prevSpan ? coverage(prevSpan, TODAY_IDX) : null;
  const prev = cov.complete && prevCov?.complete ? focusStats(sessions, prevSpan) : null;
  // planned: whole stored plan inside the span, and the part up to today
  const plannedAll = plannedMinutes(points, rebalances, span, WEEKLY_TARGET_HOURS);
  const plannedToDate = plannedMinutes(points, rebalances, cov.recorded, WEEKLY_TARGET_HOURS);
  const hasPlan = !!clip(span, 0, 6);
  const areaIds = [...new Set([...dynamicCats().map((c) => c.id), ...focus.sessions.map((s) => s.area)])];
  const areas = areaIds.map((id) => {
    const c = categoryById(id);
    return { id, name: c?.name ?? "Removed area", color: c?.color ?? C.hint, logged: focus.sessions.filter((s) => s.area === id).reduce((a, s) => a + s.minutes, 0),
      planned: plannedToDate[id] ?? 0, plannedAll: plannedAll[id] ?? 0, sessions: focus.sessions.filter((s) => s.area === id) };
  });
  const periods = prayerPeriods(focus.sessions, prayersFor);
  const habitRows = habits.map((h) => ({ h, stats: habitStats(h, cov.elapsed, TODAY_IDX) }));
  const obs = observations({ periodLabel: PERIOD_TEXT[period], focus, prev, periods, habits: habitRows.map((r) => ({ name: r.h.name, stats: r.stats })),
    areas: areas.map((a) => ({ name: a.name, logged: a.logged, planned: a.planned, hasPlan })) });
  return { span, cov, focus, prev, prevSpan, areas, hasPlan, periods, habitRows, obs, tasks, habits };
}
type Ins = ReturnType<typeof useInsights>;

// ── Header ───────────────────────────────────────────────────────────────────
function Header({ period, setPeriod, custom, setCustom, ins }: { period: Period; setPeriod: (p: Period) => void; custom: { from: string; to: string }; setCustom: (c: { from: string; to: string }) => void; ins: Ins }) {
  const { span, cov } = ins;
  const today = iso(NOW.date);
  const input = "h-[36px] px-[10px] rounded-[10px] text-[13px]";
  const style = { background: C.card, border: `1px solid ${C.borderStrong}`, color: C.text, fontFamily: FONT };
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-[48px] gap-y-[20px]" style={{ fontFamily: FONT }}>
      <div className="flex flex-col gap-[12px]">
      <h1 className="font-medium text-[28px] leading-[36px]" style={{ color: C.text }}>Insights</h1>
      <div className="flex flex-wrap items-center gap-[8px]">
        <Segmented label="Period" value={period} onChange={setPeriod}
          options={[["week", "This week"], ["last", "Last week"], ["30d", "Last 30 days"], ["custom", "Custom"]] as const} />
        {period === "custom" && (
          <span className="flex flex-wrap items-center gap-[6px] text-[13px]" style={{ color: C.muted }}>
            <label className="sr-only" htmlFor="ins-from">From</label>
            <input id="ins-from" type="date" className={input} style={style} max={today} value={custom.from} onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })} />
            <span aria-hidden>–</span>
            <label className="sr-only" htmlFor="ins-to">To</label>
            <input id="ins-to" type="date" className={input} style={style} max={today} value={custom.to} onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })} />
          </span>
        )}
      </div>
      <p data-coverage className="text-[12px] leading-[18px]" style={{ color: C.hint }}>
        {rangeLabel(span)}
        {cov.recordedDays === 0 ? " · nothing on record" : cov.complete ? "" : ` · only ${rangeLabel(cov.recorded!)} on record (${cov.recordedDays} of ${cov.elapsedDays} days)`}
      </p>
      </div>
      <Overview ins={ins} />
    </header>
  );
}

// ── Overview ─────────────────────────────────────────────────────────────────
function Stat({ label, value, sub }: { label: string; value: string; sub?: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[32px] leading-[40px] font-medium" style={{ color: C.text }}>{value}</p>
      <p className="text-[12px] leading-[16px]" style={{ color: C.muted }}>{label}</p>
      {sub && <p className="text-[12px] leading-[16px] mt-[2px]" style={{ color: C.hint }}>{sub}</p>}
    </div>
  );
}
const delta = (a: number, b: number, f: (n: number) => string) => `${a >= b ? "+" : "−"}${f(Math.abs(a - b))} vs previous period`;

function Overview({ ins }: { ins: Ins }) {
  const { cov, focus, prev, areas } = ins;
  const none = cov.recordedDays === 0;
  const plannedToDate = areas.reduce((a, x) => a + x.planned, 0);
  const vsPlan = focus.minutes - plannedToDate;
  return (
    <section data-overview aria-label="Overview" style={{ fontFamily: FONT }}>
      <div className="flex flex-wrap gap-x-[40px] gap-y-[16px]">
        <Stat label="Focused" value={none ? "—" : fmtHours(focus.minutes)}
          sub={none ? "not on record" : prev ? delta(focus.minutes, prev.minutes, fmtHours) : plannedToDate ? `${vsPlan >= 0 ? "+" : "−"}${fmtHours(Math.abs(vsPlan))} vs plan so far` : undefined} />
        <Stat label="Active days" value={none ? "—" : `${focus.activeDays} of ${cov.recordedDays}`}
          sub={none ? "not on record" : prev ? delta(focus.activeDays, prev.activeDays, String) : undefined} />
        <Stat label="Avg session" value={none || !focus.count ? "—" : `${Math.round(focus.avg)}m`}
          sub={none ? "not on record" : !focus.count ? "no sessions" : prev && prev.count ? delta(Math.round(focus.avg), Math.round(prev.avg), (n) => `${n}m`) : `${focus.count} ${focus.count === 1 ? "session" : "sessions"}`} />
      </div>
    </section>
  );
}

// ── Planned vs actual ────────────────────────────────────────────────────────
function PlanBar({ color, logged, planned, plannedAll, max }: { color: string; logged: number; planned: number; plannedAll: number; max: number }) {
  const w = (m: number) => `${(m / max) * 100}%`;
  return (
    <span aria-hidden className="relative block h-[14px]">
      <span className="absolute inset-y-0 left-0 rounded-[4px]" style={{ width: w(plannedAll), background: hatch(color) }} />
      <span className="absolute left-0 top-[3px] bottom-[3px] rounded-[4px]" style={{ width: w(logged), background: color, minWidth: logged ? 3 : 0 }} />
      {planned > 0 && planned < plannedAll && <span className="absolute -top-[3px] -bottom-[3px] w-[2px] rounded-full" style={{ left: w(planned), background: C.text }} />}
    </span>
  );
}

function PlannedVsActual({ ins }: { ins: Ins }) {
  const { areas, hasPlan, cov, span } = ins;
  const rows = areas.filter((a) => a.plannedAll > 0 || a.logged > 0);
  const tot = rows.reduce((t, a) => ({ logged: t.logged + a.logged, planned: t.planned + a.planned, plannedAll: t.plannedAll + a.plannedAll }), { logged: 0, planned: 0, plannedAll: 0 });
  const max = Math.max(1, ...rows.map((a) => Math.max(a.plannedAll, a.logged)));
  const partWeek = tot.plannedAll > tot.planned;
  return (
    <section data-planned-actual className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title="Planned vs actual" />
      {!hasPlan || cov.recordedDays === 0 ? (
        <p className="text-[13px]" style={{ color: C.muted }}>No weekly plan is stored for {rangeLabel(span)}.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-x-[16px] gap-y-[6px] mb-[12px] text-[12px]" style={{ color: C.muted }}>
            <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[14px] h-[10px] rounded-[3px]" style={{ background: hatch(C.dynamic) }} />Planned{partWeek ? " (whole week)" : ""}</span>
            <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[14px] h-[6px] rounded-[2px]" style={{ background: C.dynamic }} />Logged</span>
            {partWeek && <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[2px] h-[12px]" style={{ background: C.text }} />Planned by today</span>}
          </div>
          <ul className="flex flex-col gap-[14px]">
            {rows.map((a) => {
              const gap = a.logged - a.planned;
              const detail = `${fmtHours(a.logged)} logged, ${fmtHours(a.planned)} planned ${partWeek ? "by today" : "for these days"}${partWeek ? `, ${fmtHours(a.plannedAll)} for the week` : ""}`;
              return (
                <li key={a.id} data-plan-row={a.id} className="grid gap-y-[6px]" title={`${a.name}: ${detail}`}>
                  <span className="flex flex-wrap items-center gap-x-[8px]">
                    <span aria-hidden className="size-[8px] rounded-full" style={{ background: a.color }} />
                    <span className="text-[15px] font-medium" style={{ color: C.text }}>{a.name}</span>
                    <span aria-hidden className="ml-auto text-[15px] font-medium" style={{ color: C.text }}>{fmtHours(a.logged)}</span>
                    {a.planned === 0 ? <Badge label="not planned" color={C.warning} bg={tint(C.warning, 10)} />
                      : Math.abs(gap) >= 30 ? <Badge label={`${gap > 0 ? "+" : "−"}${fmtHours(Math.abs(gap))}`} color={C.text} bg={tint(C.text, 8)} />
                      : <Badge label="on pace" color={C.success} bg={tint(C.success, 10)} />}
                    <span className="sr-only">{detail}</span>
                  </span>
                  <PlanBar color={a.color} logged={a.logged} planned={a.planned} plannedAll={a.plannedAll} max={max} />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

// ── Observations ─────────────────────────────────────────────────────────────
function Observations({ ins }: { ins: Ins }) {
  return (
    <section data-observations className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title="Observations" />
      {ins.obs.length ? (
        <ul className="flex flex-col gap-[14px]">
          {ins.obs.map((o) => (
            <li key={o.id} data-obs={o.id} className="pl-[12px]" style={{ borderLeft: `2px solid ${C.border}` }}>
              <p className="text-[14px] leading-[20px]" style={{ color: C.text }}>{o.text}</p>
              <p className="text-[12px] leading-[16px] mt-[2px]" style={{ color: C.hint }}>{o.basis}</p>
            </li>
          ))}
        </ul>
      ) : <p className="text-[13px]" style={{ color: C.muted }}>Not enough recorded activity in this period to say anything reliable yet.</p>}
    </section>
  );
}

// ── Time distribution ────────────────────────────────────────────────────────
function TaskBreakdown({ sessions }: { sessions: Session[] }) {
  const { tasks } = useApp();
  const byTask = new Map<string, number>();
  for (const s of sessions) {
    const key = s.taskId == null ? "No task linked" : tasks.find((t) => t.id === s.taskId)?.title ?? "Deleted task";
    byTask.set(key, (byTask.get(key) ?? 0) + s.minutes);
  }
  return (
    <ul className="flex flex-col gap-[4px] mt-[8px] pl-[18px]">
      {[...byTask].sort((a, b) => b[1] - a[1]).map(([k, m]) => (
        <li key={k} className="flex items-baseline gap-[8px] text-[12px]">
          <span className="min-w-0 truncate" style={{ color: k === "No task linked" || k === "Deleted task" ? C.hint : C.muted }}>{k}</span>
          <span className="ml-auto shrink-0" style={{ color: C.text }}>{fmtHours(m)}</span>
        </li>
      ))}
    </ul>
  );
}

function Distribution({ ins }: { ins: Ins }) {
  const { focus, areas } = ins;
  const [open, setOpen] = useState<string | null>(null);
  const used = areas.filter((a) => a.logged > 0).sort((a, b) => b.logged - a.logged);
  const idle = areas.filter((a) => a.logged === 0);
  return (
    <section data-distribution className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title="Where the time went" />
      {!focus.minutes ? <p className="text-[13px]" style={{ color: C.muted }}>No focus sessions on record for this period.</p> : (
        <>
          <span role="img" aria-label={used.map((a) => `${a.name} ${pct(a.logged, focus.minutes)}%`).join(", ")} className="flex h-[14px] gap-[2px] mb-[16px]">
            {used.map((a) => <span key={a.id} title={`${a.name} · ${fmtHours(a.logged)} · ${pct(a.logged, focus.minutes)}%`} className="h-full rounded-[4px]" style={{ width: `${(a.logged / focus.minutes) * 100}%`, background: a.color }} />)}
          </span>
          <ul className="flex flex-col">
            {used.map((a) => (
              <li key={a.id} data-dist-row={a.id} style={{ borderTop: `1px solid ${C.border}` }}>
                <button type="button" aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? null : a.id)}
                  className="w-full min-h-[44px] flex items-center gap-[8px] px-[4px] rounded-[8px] text-left hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
                  {open === a.id ? <ChevronDown aria-hidden className="w-[14px] h-[14px]" style={{ color: C.muted }} /> : <ChevronRight aria-hidden className="w-[14px] h-[14px]" style={{ color: C.muted }} />}
                  <span aria-hidden className="size-[8px] rounded-full shrink-0" style={{ background: a.color }} />
                  <span className="text-[14px] font-medium min-w-0 truncate" style={{ color: C.text }}>{a.name}</span>
                  <span className="ml-auto text-[13px] shrink-0" style={{ color: C.text }}>{fmtHours(a.logged)}</span>
                  <span className="w-[40px] text-right text-[13px] shrink-0" style={{ color: C.muted }}>{pct(a.logged, focus.minutes)}%</span>
                  <span className="sr-only">, {a.sessions.length} sessions. Show tasks</span>
                </button>
                {open === a.id && <div className="pb-[10px]"><TaskBreakdown sessions={a.sessions} /></div>}
              </li>
            ))}
          </ul>
          {idle.length > 0 && <p className="text-[12px] mt-[10px] pt-[10px]" style={{ color: C.hint, borderTop: `1px solid ${C.border}` }}>No time logged: {idle.map((a) => a.name).join(", ")}</p>}
        </>
      )}
    </section>
  );
}

// ── When you focus ───────────────────────────────────────────────────────────
function WhenYouFocus({ ins }: { ins: Ins }) {
  const { periods, focus } = ins;
  const max = Math.max(1, ...periods.map((p) => p.minutes));
  const top = focus.minutes ? [...periods].sort((a, b) => b.minutes - a.minutes)[0] : null;
  return (
    <section data-when className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title="When you focus" />
      {!focus.count ? <p className="text-[13px]" style={{ color: C.muted }}>No focus sessions on record for this period.</p> : (
        <>
          <ul className="flex flex-col gap-[10px]">
            {periods.map((p) => (
              <li key={p.label} data-period={p.label} className="grid items-center gap-x-[12px] grid-cols-[104px_minmax(0,1fr)_40px_40px] sm:grid-cols-[112px_minmax(0,1fr)_40px_40px]"
                title={`${p.label}: ${fmtHours(p.minutes)} · ${p.count} sessions started${p.count ? ` · avg ${Math.round(p.avg)}m` : ""}`}>
                <span className="text-[13px]" style={{ color: p === top ? C.text : C.muted, fontWeight: p === top ? 500 : 400 }}>{p.label}</span>
                <span aria-hidden className="h-[8px] rounded-full overflow-hidden" style={{ background: C.bg }}>
                  <span className="block h-full rounded-full" style={{ width: `${(p.minutes / max) * 100}%`, background: C.dynamic, minWidth: p.minutes ? 3 : 0 }} />
                </span>
                <span className="text-[13px] text-right" style={{ color: p.minutes ? C.text : C.hint }}>{fmtHours(p.minutes)}</span>
                <span className="text-[12px] text-right" style={{ color: C.hint }}>{p.minutes ? `${pct(p.minutes, focus.minutes)}%` : ""}</span>
                {p.count > 0 && <span className="sr-only">{p.count} {p.count === 1 ? "session" : "sessions"} started, avg {Math.round(p.avg)}m</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// ── Progress over time ───────────────────────────────────────────────────────
function Progress({ ins }: { ins: Ins }) {
  const { sessions, points, rebalances } = useApp();
  const { span, cov, prev, prevSpan } = ins;
  const days = spanDays(span);
  const weekly = days.length > 31;
  const plannedDay = (d: number) => Object.values(plannedMinutes(points, rebalances, { from: d, to: d }, WEEKLY_TARGET_HOURS)).reduce((a, b) => a + b, 0);
  type Bar = { key: number; label: string; title: string; min: number; plan: number; state: "logged" | "ahead" | "none" };
  const bars: Bar[] = weekly
    ? [...new Set(days.map((d) => Math.floor(d / 7)))].map((w) => {
        const ds = days.filter((d) => Math.floor(d / 7) === w);
        const s: Span = { from: ds[0], to: ds[ds.length - 1] };
        const c = coverage(s, TODAY_IDX);
        return { key: w, label: fmt.dayMonth(dateOf(s.from)), title: rangeLabel(s), min: focusStats(sessions, c.recorded).minutes, plan: 0,
          state: c.elapsedDays === 0 ? "ahead" : c.recordedDays === 0 ? "none" : "logged" };
      })
    : days.map((d) => ({ key: d, label: days.length > 10 ? String(dateOf(d).getDate()) : fmt.short(dateOf(d)).slice(0, 3), title: fmt.short(dateOf(d)),
        min: focusStats(sessions, { from: d, to: d }).minutes, plan: d <= 6 && d >= 0 ? plannedDay(d) : 0,
        state: d > TODAY_IDX ? "ahead" : d < 0 ? "none" : "logged" }));
  const max = Math.max(60, ...bars.map((b) => Math.max(b.min, b.plan)));
  const showPlan = bars.some((b) => b.plan > 0);
  return (
    <section data-progress className={`${CARD} flex-1`} style={{ fontFamily: FONT }}>
      <CardTitle title={weekly ? "Focus per week" : "Focus per day"} />
      {cov.recordedDays === 0 ? <p className="text-[13px]" style={{ color: C.muted }}>No sessions are on record for {rangeLabel(span)}, so there's no trend to show.</p> : <>
      <div className="flex flex-wrap gap-x-[16px] gap-y-[6px] mb-[12px] text-[12px]" style={{ color: C.muted }}>
        <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[10px] h-[10px] rounded-[3px]" style={{ background: C.dynamic }} />Logged</span>
        {showPlan && <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[10px] h-[2px]" style={{ background: tint(C.text, 45) }} />Planned</span>}
        {bars.some((b) => b.state === "none") && <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[10px] h-[10px] rounded-[3px]" style={{ border: `1px dashed ${C.borderStrong}` }} />Not on record</span>}
        {bars.some((b) => b.state === "ahead") && <span className="flex items-center gap-[6px]"><span aria-hidden className="w-[10px] h-[2px]" style={{ background: C.border }} />Ahead</span>}
      </div>
      <div className="flex items-end h-[140px]" style={{ gap: bars.length > 14 ? 2 : 6 }}>
        {bars.map((b) => (
          <div key={b.key} className="relative flex-1 min-w-0 h-full flex flex-col justify-end"
            title={`${b.title}: ${b.state === "none" ? "not on record" : b.state === "ahead" ? "ahead" : fmtHours(b.min)}${b.plan ? ` · planned ${fmtHours(b.plan)}` : ""}`}>
            {b.state === "none" && <span className="block h-full rounded-[4px]" style={{ border: `1px dashed ${C.border}` }} />}
            {b.state === "ahead" && <span className="block h-[2px] rounded-full" style={{ background: C.border }} />}
            {b.state === "logged" && (b.min
              ? <span className="block rounded-t-[4px]" style={{ height: `${(b.min / max) * 100}%`, background: C.dynamic }} />
              : <span className="block h-[2px] rounded-full" style={{ background: C.borderStrong }} />)}
            {b.plan > 0 && <span aria-hidden className="absolute inset-x-0 h-[2px]" style={{ bottom: `${(b.plan / max) * 100}%`, background: tint(C.text, 45) }} />}
          </div>
        ))}
      </div>
      <div aria-hidden className="flex mt-[6px]" style={{ gap: bars.length > 14 ? 2 : 6 }}>
        {bars.map((b, i) => (
          <span key={b.key} className="flex-1 min-w-0 text-center text-[10px] overflow-hidden" style={{ color: b.key === TODAY_IDX && !weekly ? C.primaryDark : C.hint }}>
            {bars.length <= 14 || i % 5 === 0 || i === bars.length - 1 ? b.label : ""}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Focused hours {weekly ? "per week" : "per day"}</caption>
        <tbody>{bars.map((b) => <tr key={b.key}><th>{b.title}</th><td>{b.state === "none" ? "not on record" : b.state === "ahead" ? "ahead" : fmtHours(b.min)}</td></tr>)}</tbody>
      </table>
      {prev && <p className="text-[12px] mt-[12px]" style={{ color: C.hint }}>Previous period ({rangeLabel(prevSpan!)}): {fmtHours(prev.minutes)}, active {prev.activeDays} days.</p>}
      </>}
    </section>
  );
}

// ── Habits ───────────────────────────────────────────────────────────────────
function Habits({ ins }: { ins: Ins }) {
  const { habitRows, cov, habits, prevSpan } = ins;
  const all = habitRows.reduce((t, r) => ({ done: t.done + r.stats.done, of: t.of + r.stats.scheduled, late: t.late + r.stats.late, miss: t.miss + r.stats.miss }), { done: 0, of: 0, late: 0, miss: 0 });
  const daily = cov.elapsed ? habitDaily(habits, cov.elapsed, TODAY_IDX) : [];
  // previous period: compared only when every one of its days has habit records
  const prevE = prevSpan ? coverage(prevSpan, TODAY_IDX).elapsed : null;
  const prevDaily = prevE ? habitDaily(habits, prevE, TODAY_IDX) : [];
  const prevOk = prevDaily.length > 0 && prevDaily.every((d) => d.of > 0);
  const prevRate = prevOk ? prevDaily.reduce((a, d) => a + d.done, 0) / prevDaily.reduce((a, d) => a + d.of, 0) : null;
  const rated = habitRows.filter((r) => r.stats.scheduled >= 3);
  const best = [...rated].sort((a, b) => b.stats.rate! - a.stats.rate!)[0];
  return (
    <section data-habits className={`${CARD} flex-1`} style={{ fontFamily: FONT }}>
      <CardTitle title="Habits" />
      {!all.of ? <p className="text-[13px]" style={{ color: C.muted }}>No habit records for this period.</p> : (
        <>
          <div className="flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px]">
            <p className="text-[32px] leading-[40px] font-medium" style={{ color: C.text }} title={`${all.done} of ${all.of} habit-days done`}>{pct(all.done, all.of)}%</p>
            {all.late > 0 && <Badge label={`${all.late} late`} color={C.warning} bg={tint(C.warning, 10)} />}
            {all.miss > 0 && <Badge label={`${all.miss} missed`} color={C.danger} bg={tint(C.danger, 8)} />}
            <span className="sr-only">{all.done} of {all.of} habit-days done{all.late ? ` · ${all.late} late` : ""}{all.miss ? ` · ${all.miss} missed` : ""}</span>
          </div>
          {prevRate != null && <p className="text-[12px]" style={{ color: C.hint }} title={rangeLabel(prevE!)}>Previous period: {Math.round(prevRate * 100)}%</p>}
          {daily.length > 1 && (
            <div className="mt-[14px]">
              <div role="img" aria-label="Completion each day" className="flex" style={{ gap: daily.length > 14 ? 2 : 4 }}>
                {daily.map((d) => (
                  <span key={d.day} title={`${fmt.short(dateOf(d.day))}: ${d.of ? `${d.done} of ${d.of}` : "no record"}`} className="flex-1 h-[20px] rounded-[4px]"
                    style={d.rate == null ? { border: `1px dashed ${C.border}` } : { background: d.rate === 0 ? C.bg : tint(C.success, 20 + d.rate * 70), boxShadow: d.rate === 0 ? `inset 0 0 0 1px ${C.border}` : undefined }} />
                ))}
              </div>
              <p className="flex justify-between text-[10px] mt-[4px]" style={{ color: C.hint }}><span>{fmt.dayMonth(dateOf(daily[0].day))}</span><span>{fmt.dayMonth(dateOf(daily[daily.length - 1].day))}</span></p>
            </div>
          )}
          <ul className="flex flex-col gap-[12px] mt-[16px]">
            {habitRows.map(({ h, stats }) => {
              const tag = !stats.scheduled ? null : stats.scheduled >= 3 && stats.rate! < 0.7 ? "attention" : stats.late >= 3 ? "late" : best && best.h.id === h.id && stats.rate! >= 0.85 ? "best" : null;
              return (
                <li key={h.id} data-ins-habit={h.name} className="grid items-center gap-x-[12px]" style={{ gridTemplateColumns: "minmax(0,1fr) 44px" }}
                  title={stats.scheduled ? `${stats.done} of ${stats.scheduled} ${stats.scheduled === 1 ? "day" : "days"}${stats.late ? ` · ${stats.late} late` : ""}${stats.miss ? ` · ${stats.miss} missed` : ""}` : "no record in this period"}>
                  <span className="flex flex-wrap items-center gap-x-[8px] gap-y-[2px] min-w-0">
                    <span aria-hidden className="size-[8px] rounded-full" style={{ background: h.color }} />
                    <span className="text-[14px] font-medium" style={{ color: C.text }}>{h.name}</span>
                    {tag === "best" && <Badge label="Most consistent" color={C.success} bg={tint(C.success, 10)} />}
                    {tag === "attention" && <Badge label="Needs attention" color={C.warning} bg={tint(C.warning, 10)} />}
                    {tag === "late" && <Badge label="Often late" color={C.warning} bg={tint(C.warning, 10)} />}
                  </span>
                  <span className="text-[13px] text-right" style={{ color: stats.scheduled ? C.text : C.hint }}>{stats.rate == null ? "—" : `${pct(stats.done, stats.scheduled)}%`}</span>
                  <span className="sr-only">{stats.scheduled ? `${stats.done} of ${stats.scheduled} ${stats.scheduled === 1 ? "day" : "days"}${stats.late ? `, ${stats.late} late` : ""}${stats.miss ? `, ${stats.miss} missed` : ""}` : "no record in this period"}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function Method() {
  const li = "text-[12px] leading-[18px]";
  return (
    <details className={CARD} style={{ fontFamily: FONT }}>
      <summary className="cursor-pointer text-[14px] font-medium min-h-[24px] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ color: C.text }}>How Insights calculates</summary>
      <ul className="flex flex-col gap-[6px] mt-[12px] list-disc pl-[18px]" style={{ color: C.muted }}>
        <li className={li}><b>Focused time</b> is the sum of logged sessions (timer or logged by hand). Completed tasks never add time.</li>
        <li className={li}><b>Active days</b> are recorded days with at least one session; <b>average session</b> is focused time ÷ sessions.</li>
        <li className={li}><b>Planned time</b> comes from your weekly points: each area's planned hours (as on Week) spread evenly over 7 days. A rebalance applies from its day onward.</li>
        <li className={li}><b>Prayer periods</b> use each day's own prayer times. A session that crosses a prayer is split at the prayer by minutes.</li>
        <li className={li}><b>Habit completion</b> counts only days with a record. Days before a habit existed aren't missed, and today isn't missed until the day is over.</li>
        <li className={li}><b>Comparisons</b> appear only when every elapsed day of both periods is on record. This prototype keeps sessions and the plan for the current week only, plus a short habit log.</li>
      </ul>
    </details>
  );
}

export function InsightsPage() {
  const [period, setPeriod] = useState<Period>("week");
  const [custom, setCustom] = useState({ from: iso(addDays(NOW.date, -13)), to: iso(NOW.date) });
  const ins = useInsights(period, custom);
  return (
    <div className={PAGE} data-insights={period}>
      <Header period={period} setPeriod={setPeriod} custom={custom} setCustom={setCustom} ins={ins} />
      {/* two stacked columns, like Week: no card waits on a taller neighbour, and the last card of each column stretches so both end together */}
      <div className="grid gap-[24px] items-stretch grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-[24px] min-w-0">
          <PlannedVsActual ins={ins} />
          <WhenYouFocus ins={ins} />
          <Progress ins={ins} />
        </div>
        <div className="flex flex-col gap-[24px] min-w-0">
          <Observations ins={ins} />
          <Distribution ins={ins} />
          <Habits ins={ins} />
        </div>
      </div>
      <Method />
    </div>
  );
}
