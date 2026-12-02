// settings.tsx — four rows: account, location & prayer times, week start, your data.
import { useState } from "react";
import { Download, Trash2, Plus } from "lucide-react";
import { C, MONO, CARD, PAGE, PageHeader, CardTitle, Segmented, GhostBtn, OutlineBtn, PrimaryBtn, Dialog } from "./ui";
import type { BlockType } from "./ui";
import { useApp, HabitTimeFields, fmtDur } from "./features";
import { LOCATION, PRAYERS, WEEK_DAYS, TODAY_BLOCKS, blockByName, habitTime, hm } from "./data";
import type { Habit } from "./model";

const FONT = "'Poppins',sans-serif";

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={CARD} style={{ fontFamily: FONT }}>
      <CardTitle title={title} />
      <div className="flex flex-col gap-[8px]">{children}</div>
    </section>
  );
}

const T = ({ t }: { t: number }) => <span style={{ fontFamily: MONO }}>{hm(t)}</span>;

function EditHabitDialog({ h, onClose }: { h: Habit; onClose: () => void }) {
  const { updateHabit, showToast } = useApp();
  const [block, setBlock] = useState(h.block);
  const [minutes, setMinutes] = useState(h.minutes);
  const save = () => { updateHabit(h.id, { block, minutes }); showToast(`${h.name} moved`); onClose(); };
  return (
    <Dialog title={`${h.name}'s time`} width={480} onClose={onClose} dirty={block !== h.block || minutes !== h.minutes}
      foot={<div className="ml-auto flex gap-[10px]"><OutlineBtn sm onClick={onClose}>Cancel</OutlineBtn><PrimaryBtn sm onClick={save}>Save</PrimaryBtn></div>}>
      <HabitTimeFields block={block} minutes={minutes} onBlock={setBlock} onMinutes={setMinutes} />
    </Dialog>
  );
}

/** Habits at fixed times, and which prayer blocks are focus time or rest. */
function YourDay() {
  const { habits, blockTypes, setBlockType, openModal } = useApp();
  const [editing, setEditing] = useState<Habit | null>(null);
  return (
    <Row title="Your day">
      <p className="text-[13px]" style={{ color: C.muted }}>Habits happen at the same time every day. The rest of each block is focus time or rest.</p>
      <h3 className="text-[14px] font-medium mt-[8px]" style={{ color: C.text }}>Habits</h3>
      <ul className="flex flex-col">
        {habits.map((h) => {
          const w = habitTime(h);
          return (
            <li key={h.id} className="flex items-center gap-[12px] min-h-[52px]">
              <span aria-hidden className="size-[10px] rounded-full shrink-0" style={{ background: h.color }} />
              <span className="flex-1 min-w-0">
                <span className="block text-[14px] font-medium" style={{ color: C.text }}>{h.name}</span>
                <span className="block text-[12px]" style={{ color: C.muted }}>{blockByName(h.block)?.label} · {fmtDur(h.minutes)} · <T t={w.start} />–<T t={w.end} /></span>
              </span>
              <GhostBtn sm onClick={() => setEditing(h)}>Edit<span className="sr-only"> {h.name}</span></GhostBtn>
            </li>
          );
        })}
      </ul>
      <div><GhostBtn sm onClick={() => openModal({ type: "category", mode: "create", catType: "routine" })}><Plus aria-hidden className="w-[13px] h-[13px]" />Add habit</GhostBtn></div>
      <h3 className="text-[14px] font-medium mt-[12px]" style={{ color: C.text }}>Blocks</h3>
      <ul className="flex flex-col">
        {TODAY_BLOCKS.map((b) => (
          <li key={b.name} className="flex items-center gap-[12px] min-h-[52px]">
            <span className="flex-1 min-w-0">
              <span className="block text-[14px]" style={{ color: C.text }}>{b.label}</span>
              <span className="block text-[12px]" style={{ fontFamily: MONO, color: C.muted }}>{b.start}–{b.end}</span>
            </span>
            <Segmented<BlockType> small label={`${b.label}: use this time for`} value={blockTypes[b.name] ?? b.type} onChange={(t) => setBlockType(b.name, t)}
              options={[["dynamic", "Focus"], ["skip", "Rest"]] as const} />
          </li>
        ))}
      </ul>
      {editing && <EditHabitDialog h={editing} onClose={() => setEditing(null)} />}
    </Row>
  );
}

export function SettingsPage() {
  const { showToast } = useApp();
  const [weekStart, setWeekStart] = useState<string>(WEEK_DAYS[0]);
  return (
    <div className={`${PAGE} max-w-[720px] w-full mx-auto`}>
      <PageHeader eyebrow="Ahmad · ahmad@example.com" title="Settings" />
      <Row title="Account">
        <p className="text-[14px]" style={{ color: C.text }}>ahmad@example.com</p>
        <p className="text-[12px]" style={{ color: C.hint }}>Signed in with Google</p>
      </Row>
      <Row title="Location & prayer times">
        <p className="text-[14px]" style={{ color: C.text }}>{LOCATION.city} · {LOCATION.method}</p>
        <p className="text-[12px]" style={{ color: C.hint }}>
          Today: {PRAYERS.map((p) => <span key={p.name} className="inline-block mr-[10px] whitespace-nowrap">{p.name} <span style={{ fontFamily: MONO }}>{p.time}</span></span>)}
        </p>
      </Row>
      <YourDay />
      <Row title="Week starts on">
        <Segmented label="Week starts on" value={weekStart} onChange={setWeekStart} options={WEEK_DAYS.map((d) => [d, d] as const)} small />
        <p className="text-[12px]" style={{ color: C.hint }}>Not applied in this prototype yet: weeks run Monday to Sunday.</p>
      </Row>
      <Row title="Your data">
        <div className="flex flex-wrap gap-[10px]">
          <GhostBtn sm onClick={() => showToast("Export started — you'll get a file")}><Download aria-hidden className="w-[13px] h-[13px]" />Export</GhostBtn>
          <GhostBtn sm danger onClick={() => showToast("Account deletion needs a confirmation email")}><Trash2 aria-hidden className="w-[13px] h-[13px]" />Delete account</GhostBtn>
        </div>
      </Row>
    </div>
  );
}
