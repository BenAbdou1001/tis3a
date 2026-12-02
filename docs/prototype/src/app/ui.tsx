// ui.tsx — shared design tokens, types and primitive components for Miqat.
// Extracted so both the page views (App.tsx) and the feature modules
// (features.tsx — modals, drawers, task management) share one source of truth.

import React, { useEffect, useId, useRef } from "react";
import { Check, Minus, Plus, X } from "lucide-react";

// ── Design tokens ─────────────────────────────────────────────────────────────
// Values live in src/styles/theme.css (light + dark). These are var() refs, so
// never append hex alpha (`${tint(C.x, 25)}`) — use tint(C.x, 25) instead.
const v = (name: string) => `var(--mq-${name})`;
export const C = {
  sidebar: v("sidebar"),
  sidebarActive: v("sidebar-active"),
  sidebarBorder: v("sidebar-border"),
  hover: v("hover"),
  primary: v("primary"),           // decoration only — fails as text
  primaryLight: v("primary-light"),
  primaryDark: v("primary-dark"),  // brand orange as ink, or as a fill under onFill
  onFill: v("on-fill"),            // text/icons on any solid accent fill
  routine: v("routine"),
  routineLight: v("routine-light"),
  dynamic: v("dynamic"),
  dynamicLight: v("dynamic-light"),
  bg: v("bg"),
  card: v("card"),
  border: v("border"),             // decorative: dividers, tracks
  borderStrong: v("border-strong"),// control edges: inputs, unchecked boxes
  text: v("text"),
  muted: v("muted"),
  hint: v("hint"),
  success: v("success"),
  warning: v("warning"),
  danger: v("danger"),
  scrim: v("scrim"),
};

/** Translucent version of a token color, e.g. tint(C.danger, 8) for an 8% wash. */
export const tint = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

// Category colors — warm muted palette, all same saturation family
export const CAT_COLORS: Record<string, string> = {
  bakeit:   v("cat-bakeit"),    // dusty violet
  work:     v("cat-work"),      // slate blue
  content:  v("cat-content"),   // warm amber-ochre
  orgs:     v("cat-orgs"),      // dusty rose
  sport:    v("cat-sport"),     // muted forest
  learning: v("cat-learning"),  // dusty slate-teal
  reading:  v("cat-reading"),   // muted brick
  focus:    v("cat-focus"),     // warm khaki
};

// 8 calibrated swatches offered by the category editor
export const SWATCHES: { key: string; label: string; hex: string }[] = [
  { key: "bakeit",   label: "Violet",  hex: CAT_COLORS.bakeit },
  { key: "work",     label: "Slate",   hex: CAT_COLORS.work },
  { key: "content",  label: "Ochre",   hex: CAT_COLORS.content },
  { key: "orgs",     label: "Rose",    hex: CAT_COLORS.orgs },
  { key: "sport",    label: "Forest",  hex: CAT_COLORS.sport },
  { key: "learning", label: "Teal",    hex: CAT_COLORS.learning },
  { key: "reading",  label: "Brick",   hex: CAT_COLORS.reading },
  { key: "focus",    label: "Khaki",   hex: CAT_COLORS.focus },
];

export type Page = "today" | "week" | "insights" | "settings" | "wrapup" | "welcome";

/** A prayer block is focus time or rest; habits are fixed-time slices inside blocks. */
export type BlockType = "dynamic" | "skip";

const FONT = "'Poppins',sans-serif";
// Prayer times and figures are set like a printed timetable
export const MONO = "'IBM Plex Mono',ui-monospace,monospace";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2";
// 36px-tall controls get an invisible 4px vertical extension → 44px hit area
// without changing layout (siblings sit side by side, so only extend vertically).
const HIT_Y = "relative after:absolute after:inset-x-0 after:-inset-y-[4px]";
const BTN = `flex items-center gap-[8px] rounded-[10px] font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:active:scale-[0.98] ${FOCUS}`;
const SIZE = (sm?: boolean) => (sm ? `h-[36px] px-[12px] text-[14px] ${HIT_Y}` : "h-[44px] px-[16px] text-[14px]");

/** Invisible square around a small control so its hit area reaches 44px. */
const HitArea = ({ size }: { size: number }) =>
  size < 44 ? <span aria-hidden className="absolute" style={{ inset: -(44 - size) / 2 }} /> : null;

// ── Layout scale ────────────────────────────────────────────────────────────
// One scale for every screen: page stack gap 24 · card padding 24 (20 under 640px) ·
// card title 18/26 medium, 16px above content · rows ≥44px · page title 28/36.
export const CARD = "rounded-[16px] bg-[var(--mq-card)] p-[20px] sm:p-[24px]";
export const PAGE = "flex flex-col gap-[24px]";

export function PageHeader({ eyebrow, title }: { eyebrow: React.ReactNode; title: string }) {
  return (
    <div style={{ fontFamily: FONT }}>
      <p className="text-[13px] leading-[20px] mb-[4px]" style={{ color: C.muted }}>{eyebrow}</p>
      <h1 className="font-medium text-[28px] leading-[36px]" style={{ color: C.text }}>{title}</h1>
    </div>
  );
}

/** Card heading row: title (+ optional hint line) on the left, an action or legend on the right. */
export function CardTitle({ title, sub, action }: { title: string; sub?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-[12px] gap-y-[8px] mb-[16px]" style={{ fontFamily: FONT }}>
      <div className="min-w-0">
        <h2 className="font-medium text-[18px] leading-[26px]" style={{ color: C.text }}>{title}</h2>
        {sub && <p className="text-[12px] leading-[16px] mt-[2px]" style={{ color: C.hint }}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

// ── Shared primitives ───────────────────────────────────────────────────────
export function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span
      className="inline-flex items-center px-[8px] py-[2px] rounded-full text-[11px] font-medium"
      style={{ color, background: bg, fontFamily: FONT }}
    >
      {label}
    </span>
  );
}

export function PrimaryBtn({ children, onClick, sm, disabled }: { children: React.ReactNode; onClick?: () => void; sm?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${BTN} ${SIZE(sm)} enabled:hover:brightness-95`}
      style={{ background: C.primaryDark, color: C.onFill, fontFamily: FONT, opacity: disabled ? 0.45 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
    >
      {children}
    </button>
  );
}

export function OutlineBtn({ children, onClick, sm }: { children: React.ReactNode; onClick?: () => void; sm?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${BTN} ${SIZE(sm)} border hover:bg-[var(--mq-bg)]`}
      style={{ borderColor: C.border, color: C.text, background: C.card, fontFamily: FONT }}
    >
      {children}
    </button>
  );
}

export function GhostBtn({ children, onClick, sm, danger }: { children: React.ReactNode; onClick?: () => void; sm?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${BTN} h-[36px] ${HIT_Y} ${sm ? "px-[12px] text-[13px]" : "px-[16px] text-[14px]"} hover:brightness-[0.98]`}
      style={{ background: danger ? `${tint(C.danger, 6)}` : C.bg, color: danger ? C.danger : C.muted, border: `1px solid ${danger ? `${tint(C.danger, 13)}` : C.border}`, fontFamily: FONT }}
    >
      {children}
    </button>
  );
}

// ── Accessible primitives ────────────────────────────────────────────────────
// Every control below: real <button>, visible focus ring, ≥44px hit area,
// and state exposed to assistive tech (aria-pressed / aria-checked / dialog).

/** Icon-only button. `label` is required — it's the accessible name and tooltip. */
export function IconButton({ label, onClick, children, variant = "ghost", size = 32, color, disabled, style }: {
  label: string; onClick?: () => void; children: React.ReactNode;
  variant?: "ghost" | "outline" | "soft"; size?: number; color?: string; disabled?: boolean; style?: React.CSSProperties;
}) {
  return (
    <button
      type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={`relative shrink-0 rounded-[8px] flex items-center justify-center transition-colors enabled:hover:bg-[var(--mq-hover)] disabled:cursor-not-allowed ${FOCUS}`}
      style={{
        width: size, height: size, color: color ?? C.muted, opacity: disabled ? 0.45 : 1,
        background: variant === "outline" ? C.card : variant === "soft" ? C.bg : "transparent",
        // ring as inset shadow, not border: a border shrinks the padding box the HitArea is measured from
        boxShadow: variant === "outline" ? `inset 0 0 0 1px ${C.sidebarBorder}` : "none",
        ...style,
      }}
    >
      <HitArea size={size} />
      {children}
    </button>
  );
}

/** One-of-N toggle (view switches, filters, tabs). Exposes aria-pressed. */
export function Segmented<T extends string>({ label, options, value, onChange, accent, small }: {
  label: string;
  options: readonly (readonly [T, React.ReactNode])[];
  value: T;
  onChange: (v: T) => void;
  accent?: (v: T) => string | undefined; // optional active text color per option
  small?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-[4px] rounded-[12px] p-[3px] w-fit max-w-full" style={{ background: C.bg }}>
      {options.map(([k, text]) => {
        const on = k === value;
        return (
          <button
            key={k} type="button" aria-pressed={on} onClick={() => onChange(k)}
            className={`${small ? "h-[32px] px-[10px] text-[12px] relative after:absolute after:inset-x-0 after:-inset-y-[6px]" : `h-[36px] px-[12px] text-[13px] ${HIT_Y}`} rounded-[10px] font-medium whitespace-nowrap transition-colors ${FOCUS}`}
            style={{
              background: on ? C.card : "transparent",
              color: on ? (accent?.(k) ?? C.text) : C.muted,
              boxShadow: on ? `0 1px 3px rgba(0,0,0,0.08), inset 0 0 0 1px ${C.border}` : "none",
              fontFamily: FONT,
            }}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

/** Selectable pill (categories, durations, setup day). Tinted with `color` when selected. */
export function Chip({ selected, onClick, color = C.primaryDark, dot, dashed, disabled, title, children }: {
  selected: boolean; onClick: () => void; color?: string; dot?: boolean; dashed?: boolean; disabled?: boolean; title?: string; children: React.ReactNode;
}) {
  return (
    <button
      type="button" aria-pressed={selected} onClick={onClick} disabled={disabled} title={title}
      className={`${HIT_Y} h-[36px] px-[14px] rounded-full inline-flex items-center gap-[8px] text-[13px] font-medium whitespace-nowrap transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${FOCUS}`}
      style={{
        background: selected ? tint(color, 12) : C.bg,
        border: `1px ${dashed && !selected ? "dashed" : "solid"} ${selected ? tint(color, 50) : dashed ? C.borderStrong : C.border}`,
        color: selected ? color : C.muted,
        fontFamily: FONT,
      }}
    >
      {dot && <span aria-hidden className="size-[8px] rounded-full shrink-0" style={{ background: color }} />}
      {children}
    </button>
  );
}

/** − value + control. Announces the new value politely. */
export function Stepper({ label, value, onDec, onInc, canDec = true, canInc = true, color = C.primaryDark }: {
  label: string; value: number; onDec: () => void; onInc: () => void; canDec?: boolean; canInc?: boolean; color?: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-[8px]">
      <IconButton label={`Decrease ${label}`} onClick={onDec} disabled={!canDec} variant="soft" color={C.text} style={{ borderRadius: 999 }}>
        <Minus className="w-[14px] h-[14px]" />
      </IconButton>
      <span aria-live="polite" className="w-[24px] text-center text-[16px] font-medium" style={{ color: C.text, fontFamily: FONT }}>{value}</span>
      <IconButton label={`Increase ${label}`} onClick={onInc} disabled={!canInc} color={canInc ? C.onFill : C.muted}
        style={{ borderRadius: 999, background: canInc ? color : C.bg }}>
        <Plus className="w-[14px] h-[14px]" />
      </IconButton>
    </div>
  );
}

/** Round check-off toggle (routines, task done). role="checkbox" with a label. */
export function CheckToggle({ checked, onChange, label, color = C.success, size = 24 }: {
  checked: boolean; onChange: (next: boolean) => void; label: string; color?: string; size?: number;
}) {
  return (
    <button
      type="button" role="checkbox" aria-checked={checked} aria-label={label} title={label}
      onClick={() => onChange(!checked)}
      className={`relative shrink-0 rounded-full flex items-center justify-center transition-colors ${FOCUS}`}
      style={{ width: size, height: size, boxShadow: `inset 0 0 0 2px ${checked ? color : C.borderStrong}`, background: checked ? color : "transparent" }}
    >
      <HitArea size={size} />
      {checked && <Check aria-hidden className="w-[12px] h-[12px]" style={{ color: C.onFill }} />}
    </button>
  );
}

/**
 * Modal dialog / side drawer on the native <dialog>: focus is trapped and the
 * page behind is inert (showModal), Escape and backdrop click close it, and
 * focus returns to whatever opened it. With `dirty`, backdrop/Escape are
 * ignored so typed input isn't lost — the user must Cancel or Save.
 * Put data-autofocus on the field that should receive focus first.
 */
export function Dialog({ title, subtitle, icon, headerExtra, onClose, children, foot, width = 560, side, dirty }: {
  title: string; subtitle?: string; icon?: React.ReactNode; headerExtra?: React.ReactNode;
  onClose: () => void; children: React.ReactNode; foot?: React.ReactNode;
  width?: number; side?: "left" | "right"; dirty?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dlg = ref.current!;
    dlg.showModal();
    dlg.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => opener?.focus?.();
  }, []);
  const dismiss = () => { if (!dirty) onClose(); };
  const drawer = !!side;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); dismiss(); }}
      onClose={onClose /* browser force-closed it (e.g. repeated Escape) — keep React state in sync */}
      onClick={(e) => { if (e.target === ref.current) dismiss(); }}
      className="p-0 border-0 bg-transparent overflow-visible backdrop:bg-[var(--mq-scrim)] motion-safe:backdrop:animate-[miqatFade_150ms_ease]"
      style={drawer
        ? { margin: side === "left" ? "0 auto 0 0" : "0 0 0 auto", height: "100dvh", maxHeight: "100dvh", width, maxWidth: "100%" }
        : { width, maxWidth: "calc(100% - 32px)", margin: "auto" /* Tailwind preflight zeroes the UA centering */ }}
    >
      <div
        className="flex flex-col overflow-hidden motion-safe:animate-[miqatFade_150ms_ease]"
        style={{
          background: drawer ? C.bg : C.card, color: C.text, fontFamily: FONT,
          height: drawer ? "100%" : undefined, maxHeight: drawer ? "100%" : "88vh",
          borderRadius: drawer ? 0 : 16,
          boxShadow: drawer ? `${side === "left" ? 24 : -24}px 0 64px rgba(0,0,0,0.18)` : "0 24px 64px rgba(0,0,0,0.22)",
        }}
      >
        <div className="flex items-center gap-[10px] px-[24px] py-[12px] shrink-0" style={{ borderBottom: `1px solid ${C.border}`, background: C.card }}>
          {icon}
          <div className="min-w-0">
            <h2 id={titleId} className="font-medium text-[16px] leading-[24px]" style={{ color: C.text }}>{title}</h2>
            {subtitle && <p className="text-[12px]" style={{ color: C.hint }}>{subtitle}</p>}
          </div>
          {headerExtra}
          <span className="ml-auto" />
          <IconButton label="Close" onClick={onClose} variant="soft" size={32} style={{ borderRadius: 999 }}>
            <X className="w-[14px] h-[14px]" />
          </IconButton>
        </div>
        <div className={`overflow-y-auto ${drawer ? "flex-1 px-[24px] py-[20px]" : "px-[24px] py-[24px]"}`}>{children}</div>
        {foot && (
          <div className="flex items-center gap-[10px] px-[24px] py-[16px] shrink-0" style={{ borderTop: `1px solid ${C.border}`, background: C.card }}>
            {foot}
          </div>
        )}
      </div>
    </dialog>
  );
}
