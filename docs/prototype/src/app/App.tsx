import { useState, useEffect } from "react";
import { Sun, Calendar, ChartColumn, Settings, LogOut, Plus, Square, Check, Moon, Share2, Download, Copy } from "lucide-react";
import imgAvatar from "@/imports/Dashboard/6d1f028bc30367a84e0b1efd8a8742d7e99fd62a.png";
import { C, MONO, OutlineBtn, tint, Dialog, IconButton, Segmented, CheckToggle } from "./ui";
import type { Page } from "./ui";
import { AppProvider, useApp, useWeekStats, usePlan } from "./features";
import { SettingsPage } from "./settings";
import { TodayPage, FinishPrompt } from "./today";
import { WeekPage } from "./week";
import { InsightsPage } from "./insights";
import { WrapUpPage } from "./wrapup";
import { FirstRunPage } from "./first-run";
import { NOW, PRAYERS, TODAY_BLOCKS, TODAY_IDX, categoryById, fmt, fmtHours } from "./data";
import { pickTask } from "./model";

// ── Top navigation: one plain row on the page — brand · Today/Week · quick add + account. Scrolls with the page. ──
const navItems = [
  { id: "today" as Page,    label: "Today",    icon: Sun },
  { id: "week" as Page,     label: "Week",     icon: Calendar },
  { id: "insights" as Page, label: "Insights", icon: ChartColumn },
];
const PAGES: Record<Page, string> = { today: "Today", week: "Week", insights: "Insights", settings: "Settings", wrapup: "Wrap up", welcome: "Welcome" };

/** The running session, reachable from every page: tap to go to Today; the square stops it (from sm up). */
function LiveTimer({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { timer, stopTimer } = useApp();
  if (!timer.area) return null;
  const area = categoryById(timer.area);
  return (
    <span className="flex items-center h-[40px] pl-[12px] pr-[12px] sm:pr-[4px] rounded-full" style={{ background: C.card, boxShadow: `0 0 0 1px ${C.sidebarBorder}` }}>
      <button type="button" onClick={() => onNavigate("today")} aria-label={`Live session ${timer.display}, ${area?.name ?? "Focus"}, go to Today`}
        className="flex items-center gap-[8px] rounded-full focus-visible:outline-2 focus-visible:outline-offset-2">
        <span aria-hidden className="size-[8px] rounded-full motion-safe:animate-pulse shrink-0" style={{ background: area?.color ?? C.primary }} />
        <span className="hidden md:inline font-['Poppins',sans-serif] text-[12px]" style={{ color: C.muted }}>{area?.name ?? "Focus"}</span>
        <span className="text-[13px]" style={{ color: C.text, fontFamily: MONO }}>{timer.display}</span>
      </button>
      <span className="hidden sm:flex"><IconButton label="Stop session" onClick={stopTimer} color={C.danger} size={32}><Square className="w-[12px] h-[12px]" /></IconButton></span>
    </span>
  );
}

/** Today / Week / Insights: the active one is a white pill. On phones the inactive ones shrink to their icon (all of them under 380px). */
function NavTabs({ active, onNavigate }: { active: Page; onNavigate: (p: Page) => void }) {
  return (
    <nav aria-label="Main" className="flex items-center gap-[4px]">
      {navItems.map(({ id, label, icon: Icon }) => {
        const on = active === id;
        return (
          <button key={id} type="button" onClick={() => onNavigate(id)} aria-current={on ? "page" : undefined} title={label}
            className="h-[44px] flex items-center justify-center gap-[10px] px-[14px] sm:px-[20px] rounded-full transition-colors hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: on ? C.card : undefined, boxShadow: on ? "0 1px 2px rgba(26,17,10,0.06), 0 4px 14px rgba(26,17,10,0.07)" : "none" }}>
            <Icon aria-hidden className="w-[18px] h-[18px]" style={{ color: on ? C.text : C.muted }} />
            <span className={`${on ? "inline max-[379px]:sr-only" : "sr-only sm:not-sr-only"} font-['Poppins',sans-serif] text-[15px] font-medium`} style={{ color: on ? C.text : C.muted }}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function ProfileMenu({ onNavigate, onClose }: { onNavigate: (p: Page) => void; onClose: () => void }) {
  const go = (p: Page) => { onClose(); onNavigate(p); };
  const row = "w-full h-[44px] flex items-center gap-[10px] px-[8px] rounded-[8px] text-left hover:bg-[var(--mq-hover)] focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <Dialog title="Ahmad" subtitle="ahmad@example.com" width={320} onClose={onClose}>
      <div className="flex flex-col gap-[4px] font-['Poppins',sans-serif] text-[14px] font-medium" style={{ color: C.text }}>
        <button type="button" className={row} onClick={() => go("settings")}><Settings aria-hidden className="w-[18px] h-[18px]" style={{ color: C.muted }} />Settings</button>
        <button type="button" className={row} onClick={() => go("welcome")}><LogOut aria-hidden className="w-[18px] h-[18px]" style={{ color: C.muted }} />Sign out</button>
      </div>
    </Dialog>
  );
}

function TopNav({ active, onNavigate }: { active: Page; onNavigate: (p: Page) => void }) {
  const { openModal } = useApp();
  const [menu, setMenu] = useState(false);
  return (
    <header className="grid grid-cols-[auto_1fr_auto] sm:grid-cols-[1fr_auto_1fr] items-center gap-[8px] min-h-[56px]">
      <button type="button" onClick={() => onNavigate("today")} aria-label="Miqat, go to Today"
        className="justify-self-start flex items-center gap-[10px] h-[44px] pr-[8px] rounded-full focus-visible:outline-2 focus-visible:outline-offset-2">
        <span aria-hidden className="size-[40px] rounded-full flex items-center justify-center text-[17px]" style={{ background: C.text, color: C.bg, fontFamily: "serif" }}>م</span>
        <span className="hidden sm:inline font-['Poppins',sans-serif] text-[17px] font-medium" style={{ color: C.text }}>Miqat</span>
      </button>
      <div className="justify-self-center"><NavTabs active={active} onNavigate={onNavigate} /></div>
      <div className="justify-self-end flex items-center gap-[4px] sm:gap-[8px]">
        <LiveTimer onNavigate={onNavigate} />
        <IconButton label="Quick add task" onClick={() => openModal({ type: "quickAdd" })} size={40} color={C.text} style={{ borderRadius: 999 }}><Plus className="w-[20px] h-[20px]" /></IconButton>
        <button type="button" aria-label="Account menu" onClick={() => setMenu(true)}
          className="relative shrink-0 size-[44px] rounded-full overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ background: C.card, boxShadow: `0 0 0 3px ${C.card}, 0 2px 8px rgba(26,17,10,0.10)` }}>
          <img src={imgAvatar} alt="" className="absolute inset-0 w-full h-full object-cover" />
        </button>
      </div>
      {menu && <ProfileMenu onNavigate={onNavigate} onClose={() => setMenu(false)} />}
    </header>
  );
}

// ── Prayer-clock ring geometry (share card) ───────────────────────────────────
function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const [x1, y1] = polar(cx, cy, r, endDeg);
  const [x2, y2] = polar(cx, cy, r, startDeg);
  const large = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 0 ${x2} ${y2}`;
}
const minToDeg = (m: number) => (m / 1440) * 360;

// ── Daily Close (Feature 16) ──────────────────────────────────────────────────
const CLOSE_DATE_LONG = fmt.long(NOW.date);
/** Today's figures for the close + share card; the seal routine is the first habit (Quran). */
function useClose() {
  const { habits } = useApp();
  const { today, todayMin } = useWeekStats();
  return { today, sessions: today.length, hours: fmtHours(todayMin), streak: habits[0]?.streak ?? 0, consistency: habits[0]?.consistency ?? 0, seal: habits[0]?.color ?? C.primary, habits };
}

// Today's logged sessions rendered as 30-minute colored cells (shared by close + share)
function MiniSessionGrid({ size = 12, gap = 3 }: { size?: number; gap?: number }) {
  const cells: string[] = [];
  useClose().today.forEach((s) => {
    const n = Math.max(1, Math.round(s.minutes / 30));
    const c = categoryById(s.area)?.color || C.primary;
    for (let i = 0; i < n; i++) cells.push(c);
  });
  return (
    <div className="flex flex-wrap" style={{ gap }}>
      {cells.map((c, i) => <div key={i} className="rounded-[3px]" style={{ width: size, height: size, background: c }} />)}
    </div>
  );
}

function DailyCloseModal({ note, setNote }: { note: string; setNote: (s: string) => void }) {
  const { closeDailyModal, openShare, closeDay, showToast, toggleHabit, tasks, blockTypes } = useApp();
  const tomorrow = usePlan()(TODAY_IDX + 1);
  const { sessions: CLOSE_SESSIONS, hours: CLOSE_HOURS, streak: CLOSE_STREAK, seal, habits, today } = useClose();
  // what's left: tasks worked on today but not done, and where tomorrow starts (read from the plan)
  const unfinished = tasks.filter((t) => !t.done && today.some((s) => s.taskId === t.id));
  const firstFocus = TODAY_BLOCKS.find((b) => (blockTypes[b.name] ?? b.type) === "dynamic");
  const firstAreaId = firstFocus ? tomorrow[firstFocus.name] : undefined;
  const firstArea = firstAreaId ? categoryById(firstAreaId) : undefined;
  const firstTask = firstAreaId ? pickTask(tasks, firstAreaId) : undefined;
  const finalize = () => closeDay({ date: fmt.short(NOW.date), sessions: CLOSE_SESSIONS, hours: CLOSE_HOURS, color: seal });

  return (
    <Dialog width={520} onClose={closeDailyModal}
      icon={<Moon aria-hidden className="w-[16px] h-[16px]" style={{ color: seal }} />}
      title="Close the day" subtitle={CLOSE_DATE_LONG}
      headerExtra={<span className="ml-[8px] px-[8px] py-[2px] rounded-full text-[12px] font-medium" style={{ background: C.routineLight, color: C.routine }}>After Isha</span>}
      foot={
        <>
          <span className="text-[12px] mr-auto" style={{ color: C.hint }}>No score, no guilt — just a seal.</span>
          <OutlineBtn sm onClick={() => { finalize(); closeDailyModal(); showToast("Day closed · sealed quietly"); }}>Close quietly</OutlineBtn>
          <button type="button" onClick={() => { finalize(); openShare(); }}
            className="relative h-[36px] flex items-center gap-[8px] px-[16px] rounded-[10px] font-medium text-[14px] after:absolute after:inset-x-0 after:-inset-y-[4px] focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: seal, color: C.onFill, fontFamily: "'Poppins',sans-serif" }}>
            <Share2 aria-hidden className="w-[14px] h-[14px]" />Close & share
          </button>
        </>
      }
    >
        <div className="flex flex-col gap-[16px]">
          {/* Three stats */}
          <div className="flex flex-wrap gap-x-[28px] gap-y-[12px]">
            {[
              { label: "Sessions", value: String(CLOSE_SESSIONS) },
              { label: "Focused", value: CLOSE_HOURS },
              { label: "Streak", value: `${CLOSE_STREAK} days` },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="font-medium text-[24px]" style={{ color: label === "Streak" ? seal : C.text }}>{value}</p>
                <p className="text-[11px]" style={{ color: C.hint }}>{label}</p>
              </div>
            ))}
          </div>

          {/* Mini session grid */}
          <div>
            <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>What you built today</p>
            <MiniSessionGrid size={14} gap={3} />
          </div>

          {/* Habit completions */}
          <div>
            <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>Habits</p>
            <div className="flex gap-[8px] flex-wrap">
              {habits.map((r) => r.doneToday ? (
                <div key={r.id} className="flex items-center gap-[8px] px-[12px] py-[6px] rounded-full text-[12px] font-medium"
                  style={{ background: tint(r.color, 9), color: r.color, border: `1px solid ${tint(r.color, 19)}` }}>
                  <Check aria-hidden className="w-[12px] h-[12px]" />{r.name}
                </div>
              ) : (
                <div key={r.id} className="flex items-center gap-[8px] pl-[4px] pr-[12px] py-[2px] rounded-full text-[12px] font-medium" style={{ background: C.bg, color: C.muted, border: `1px solid ${C.border}` }}>
                  <CheckToggle size={20} checked={false} onChange={() => toggleHabit(r.id)} label={`Mark ${r.name} done`} color={r.color} />{r.name}
                </div>
              ))}
            </div>
          </div>

          {/* Optional note */}
          <div>
            <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>Worked on today, not done</p>
            {unfinished.length ? (
              <ul className="flex flex-col gap-[4px] text-[13px]">
                {unfinished.map((t) => <li key={t.id} className="flex items-center gap-[8px]"><span aria-hidden className="size-[7px] rounded-full" style={{ background: categoryById(t.area)?.color }} />{t.title}</li>)}
              </ul>
            ) : <p className="text-[13px]" style={{ color: C.muted }}>Nothing left hanging.</p>}
          </div>

          {firstFocus && <p className="text-[13px] rounded-[10px] px-[12px] py-[10px]" style={{ background: C.bg }}>
            Tomorrow starts with {firstFocus?.label} · <span style={{ fontFamily: MONO }}>{firstFocus?.start}</span>{firstArea ? ` · ${firstArea.name}` : ""}{firstTask ? ` · ${firstTask.title}` : ""}
          </p>}

          <div>
            <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>A line for future you (optional)</p>
            <textarea
              value={note} onChange={(e) => setNote(e.target.value)} rows={2}
              placeholder="e.g. Slow start, but the empty state finally clicked."
              className="w-full rounded-[12px] px-[16px] py-[12px] text-[14px] resize-none"
              style={{ background: C.bg, border: `1px solid ${C.borderStrong}`, color: C.text, fontFamily: "'Poppins',sans-serif" }}
            />
          </div>
        </div>
    </Dialog>
  );
}

// The day rendered as a prayer-clock ring — the share artifact's hero
function ShareRing({ size, hours }: { size: number; hours: string }) {
  const plan = usePlan()(TODAY_IDX);
  const cx = size / 2, cy = size / 2, sw = Math.round(size * 0.072), r = size / 2 - sw / 2 - 15;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size }}>
      <circle cx={cx} cy={cy} r={r} fill="none" style={{ stroke: C.border }} strokeWidth={sw} />
      {TODAY_BLOCKS.map((blk) => {
        const color = plan[blk.name] ? categoryById(plan[blk.name])?.color : null;
        if (!color) return null;
        const a1 = minToDeg(blk.startMin);
        const a2 = minToDeg(Math.max(blk.endMin, blk.startMin + 8));
        return <path key={blk.name} d={arcPath(cx, cy, r, a1, a2)} fill="none" style={{ stroke: color }} strokeWidth={sw} strokeLinecap="round" />;
      })}
      {PRAYERS.map((p) => {
        const [ox, oy] = polar(cx, cy, r + sw / 2 + 2, minToDeg(p.timeMin));
        const [ix, iy] = polar(cx, cy, r - sw / 2 - 2, minToDeg(p.timeMin));
        const [lx, ly] = polar(cx, cy, r + sw / 2 + 11, minToDeg(p.timeMin));
        const anchor = Math.abs(lx - cx) < 4 ? "middle" : lx > cx ? "start" : "end";
        return (
          <g key={p.name}>
            <line x1={ix} y1={iy} x2={ox} y2={oy} style={{ stroke: C.text }} strokeWidth={1.5} strokeLinecap="round" />
            <text x={lx} y={ly + 3} textAnchor={anchor} fontSize={8} style={{ fill: C.muted }} fontFamily="'Poppins',sans-serif">{p.name}</text>
          </g>
        );
      })}
      <text x={cx} y={cy - 1} textAnchor="middle" fontSize={Math.round(size * 0.17)} fontWeight={600} style={{ fill: C.text }} fontFamily="'Poppins',sans-serif">{hours}</text>
      <text x={cx} y={cy + Math.round(size * 0.12)} textAnchor="middle" fontSize={9} style={{ fill: C.hint }} fontFamily="'Poppins',sans-serif">focused</text>
    </svg>
  );
}

function ShareCardModal({ note }: { note: string }) {
  const { closeDailyModal, showToast } = useApp();
  const [fmt, setFmt] = useState<"story" | "post">("story");
  const { sessions: CLOSE_SESSIONS, hours: CLOSE_HOURS, streak: CLOSE_STREAK, consistency: CLOSE_CONSISTENCY, seal } = useClose();
  const dims = fmt === "story" ? { w: 260, h: 462 } : { w: 336, h: 420 }; // 9:16 vs 3:4
  const ringSize = fmt === "story" ? 166 : 150;
  const showNote = note.trim() && note.trim().length < 80;

  return (
    <Dialog width={440} onClose={closeDailyModal}
      icon={<Share2 aria-hidden className="w-[16px] h-[16px]" style={{ color: seal }} />}
      title="Share your close">
        <div className="flex flex-col items-center gap-[16px]">
          {/* Format toggle */}
          <Segmented label="Image format" value={fmt} onChange={setFmt}
            options={[["story", "Story · 9:16"], ["post", "Post · 3:4"]] as const} />

          {/* Preview card — prayer-clock day ring */}
          <div data-theme="light" className="rounded-[12px] overflow-hidden flex flex-col items-center" style={{ width: dims.w, height: dims.h, background: C.bg, border: `1px solid ${C.border}`, padding: 20 }}>
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-[8px]">
                <div className="size-[20px] rounded-[6px] flex items-center justify-center text-[12px]" style={{ background: C.text, color: C.bg, fontFamily: "serif" }}>م</div>
                <span className="text-[11px] font-medium" style={{ color: C.text }}>MIQAT</span>
              </div>
              <span className="text-[11px]" style={{ color: C.hint }}>{CLOSE_DATE_LONG}</span>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center w-full">
              <p className="text-[12px] mb-[8px]" style={{ color: C.hint }}>Prayer-anchored focus</p>
              <ShareRing size={ringSize} hours={CLOSE_HOURS} />
              <p className="text-[13px] text-center mt-[10px] px-[8px] leading-snug" style={{ color: C.muted }}>
                {CLOSE_SESSIONS} sessions, between Fajr and Isha
              </p>
              {showNote && (
                <p className="text-[12px] text-center mt-[8px] px-[10px] leading-snug" style={{ color: C.text }}>"{note.trim()}"</p>
              )}
            </div>

            <div className="flex items-end justify-between w-full">
              <div className="flex items-baseline gap-[8px]">
                <span className="font-medium text-[24px] leading-none" style={{ color: seal }}>{CLOSE_STREAK}</span>
                <div>
                  <p className="text-[11px] font-medium leading-none" style={{ color: C.text }}>day streak</p>
                  <p className="text-[10px]" style={{ color: C.hint }}>{CLOSE_CONSISTENCY}% all-time</p>
                </div>
              </div>
              <span className="text-[10px]" style={{ color: C.hint }}>focuspoint.app</span>
            </div>
          </div>

          {/* Share actions */}
          <div className="flex gap-[8px] w-full">
            <button type="button" onClick={() => showToast("Opening share sheet…")} className="flex-1 h-[44px] flex items-center justify-center gap-[8px] rounded-[10px] font-medium text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: seal, color: C.onFill }}>
              <Share2 aria-hidden className="w-[13px] h-[13px]" />Share to story
            </button>
            <button type="button" onClick={() => showToast("Image saved")} className="h-[44px] flex items-center justify-center gap-[8px] px-[16px] rounded-[10px] font-medium text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.bg, color: C.muted, border: `1px solid ${C.border}` }}>
              <Download aria-hidden className="w-[13px] h-[13px]" />Save
            </button>
            <button type="button" onClick={() => showToast("Copied to clipboard")} className="h-[44px] flex items-center justify-center gap-[8px] px-[16px] rounded-[10px] font-medium text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.bg, color: C.muted, border: `1px solid ${C.border}` }}>
              <Copy aria-hidden className="w-[13px] h-[13px]" />Copy
            </button>
          </div>
          <p className="text-[11px] text-center" style={{ color: C.hint }}>
            Preview — the final 1080px image is generated server-side (@vercel/og) on share.
          </p>
        </div>
    </Dialog>
  );
}

// ── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

function AppShell() {
  // ?page=week etc. opens a page directly (prototype deep link)
  const [activePage, setActivePage] = useState<Page>(() => {
    const p = new URLSearchParams(location.search).get("page");
    return p && p in PAGES ? (p as Page) : "today"; // unknown pages fall back to Today
  });
  const { dailyClose } = useApp();
  const [closeNote, setCloseNote] = useState("");
  const navigate = (p: Page) => setActivePage(p);
  useEffect(() => { window.scrollTo(0, 0); }, [activePage]); // a new page starts at its top

  // first run: full width, no navigation
  if (activePage === "welcome") {
    return (
      <main className="min-h-dvh p-[16px] sm:p-[40px] flex items-start sm:items-center" style={{ background: C.bg }}>
        <FirstRunPage onNavigate={navigate} />
      </main>
    );
  }

  // no sidebar: the navigation row and the page share one column and one background
  return (
    <div className="min-h-dvh" style={{ background: C.bg }}>
      <div className="mx-auto w-full max-w-[1600px] px-[12px] sm:px-[24px] lg:px-[40px] pt-[12px] sm:pt-[16px] pb-[40px] flex flex-col gap-[12px] sm:gap-[16px]">
        <TopNav active={activePage} onNavigate={navigate} />
        <main className="min-w-0">
          {activePage === "today"      && <TodayPage onNavigate={setActivePage} />}
          {activePage === "week"       && <WeekPage onNavigate={setActivePage} />}
          {activePage === "insights"   && <InsightsPage />}
          {activePage === "wrapup"     && <WrapUpPage onNavigate={setActivePage} />}
          {activePage === "settings"   && <SettingsPage />}
        </main>
      </div>
      <FinishPrompt page={activePage} />
      {dailyClose === "flow" && <DailyCloseModal note={closeNote} setNote={setCloseNote} />}
      {dailyClose === "share" && <ShareCardModal note={closeNote} />}
    </div>
  );
}
