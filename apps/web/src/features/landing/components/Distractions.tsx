import type { ReactNode } from 'react'

// The pulls on attention, drawn in the brand's hand: ink outlines on the card colour, one lapis detail each.
// 96 × 96 drawings; `currentColor` is the ink, so they follow light and dark.
const INK = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function Drawing({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 96 96" className="size-full overflow-visible">
      {children}
    </svg>
  )
}

/** Unread mail: an envelope with a count on its corner. */
export function Mail() {
  return (
    <Drawing>
      <rect
        x={10}
        y={24}
        width={72}
        height={52}
        rx={8}
        className="fill-card"
        {...INK}
      />
      <path d="M12 28 L46 54 L80 28" {...INK} />
      <circle cx={80} cy={24} r={11} className="fill-primary" />
      <text
        x={80}
        y={28.5}
        textAnchor="middle"
        className="font-num fill-primary-foreground text-[13px] font-semibold"
      >
        3
      </text>
    </Drawing>
  )
}

/** A deadline: a calendar leaf, tomorrow circled. */
export function Deadline() {
  return (
    <Drawing>
      <rect
        x={14}
        y={18}
        width={68}
        height={64}
        rx={8}
        className="fill-card"
        {...INK}
      />
      <path d="M14 36 H82" {...INK} />
      <path d="M32 12 V24 M64 12 V24" {...INK} />
      {[0, 1, 2, 3].map((col) =>
        [0, 1].map((row) => (
          <circle
            key={`${col}-${row}`}
            cx={28 + col * 13}
            cy={50 + row * 16}
            r={2.4}
            className="fill-current"
          />
        )),
      )}
      <circle
        cx={67}
        cy={66}
        r={9}
        fill="none"
        strokeWidth={3}
        className="stroke-primary"
      />
    </Drawing>
  )
}

/** A meeting: two speech bubbles talking over each other. */
export function Meeting() {
  return (
    <Drawing>
      <path
        d="M14 22 H58 a8 8 0 0 1 8 8 V50 a8 8 0 0 1 -8 8 H32 L20 68 V58 H14 a8 8 0 0 1 -8 -8 V30 a8 8 0 0 1 8 -8 Z"
        className="fill-card"
        {...INK}
      />
      <path
        d="M44 40 H82 a8 8 0 0 1 8 8 V64 a8 8 0 0 1 -8 8 H78 V82 L66 72 H44 a8 8 0 0 1 -8 -8 V48 a8 8 0 0 1 8 -8 Z"
        className="fill-card"
        {...INK}
      />
      <circle cx={54} cy={56} r={2.8} className="fill-primary" />
      <circle cx={63} cy={56} r={2.8} className="fill-primary" />
      <circle cx={72} cy={56} r={2.8} className="fill-primary" />
    </Drawing>
  )
}

/** A late report: a page with lines, its corner folded, a clock hand on it. */
export function Report() {
  return (
    <Drawing>
      <path d="M22 10 H60 L76 26 V86 H22 Z" className="fill-card" {...INK} />
      <path d="M60 10 V26 H76" {...INK} />
      <path d="M32 40 H64 M32 52 H64 M32 64 H50" {...INK} />
      <circle cx={70} cy={74} r={12} className="fill-primary" />
      <path
        d="M70 67 V74 L75 77"
        fill="none"
        strokeWidth={2.6}
        strokeLinecap="round"
        className="stroke-primary-foreground"
      />
    </Drawing>
  )
}

/** A workout that keeps moving: a dumbbell. */
export function Gym() {
  return (
    <Drawing>
      <path d="M30 48 H66" {...INK} strokeWidth={5} />
      <rect
        x={14}
        y={30}
        width={10}
        height={36}
        rx={3}
        className="fill-card"
        {...INK}
      />
      <rect
        x={24}
        y={36}
        width={8}
        height={24}
        rx={2}
        className="fill-primary"
      />
      <rect
        x={72}
        y={30}
        width={10}
        height={36}
        rx={3}
        className="fill-card"
        {...INK}
      />
      <rect
        x={64}
        y={36}
        width={8}
        height={24}
        rx={2}
        className="fill-primary"
      />
    </Drawing>
  )
}

/** A half-read book, its bookmark still in. */
export function Book() {
  return (
    <Drawing>
      <path
        d="M18 18 H68 a6 6 0 0 1 6 6 V80 H24 a6 6 0 0 1 -6 -6 Z"
        className="fill-card"
        {...INK}
      />
      <path d="M18 74 a6 6 0 0 1 6 -6 H74" {...INK} />
      <path d="M30 32 H60 M30 42 H52" {...INK} />
      <path d="M58 18 V58 L64 52 L70 58 V18" className="fill-primary" />
    </Drawing>
  )
}

/** A call to return: a phone, still ringing. */
export function Call() {
  return (
    <Drawing>
      <rect
        x={30}
        y={12}
        width={36}
        height={72}
        rx={9}
        className="fill-card"
        {...INK}
      />
      <path d="M42 74 H54" {...INK} />
      <path
        d="M74 30 a14 14 0 0 1 0 20 M80 24 a22 22 0 0 1 0 32"
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        className="stroke-primary"
      />
      <path
        d="M22 30 a14 14 0 0 0 0 20 M16 24 a22 22 0 0 0 0 32"
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        className="stroke-primary"
      />
    </Drawing>
  )
}

/** Notifications piling up: a bell and its count. */
export function Alerts() {
  return (
    <Drawing>
      <path
        d="M48 14 a22 22 0 0 1 22 22 V56 L78 66 H18 L26 56 V36 a22 22 0 0 1 22 -22 Z"
        className="fill-card"
        {...INK}
      />
      <path d="M40 72 a8 8 0 0 0 16 0" {...INK} />
      <rect
        x={58}
        y={8}
        width={30}
        height={22}
        rx={11}
        className="fill-primary"
      />
      <text
        x={73}
        y={23.5}
        textAnchor="middle"
        className="font-num fill-primary-foreground text-[13px] font-semibold"
      >
        12
      </text>
    </Drawing>
  )
}

/** Time that does not wait: a clock whose lapis hand runs (`data-hand` turns it). */
export function Clock() {
  return (
    <Drawing>
      <circle cx={48} cy={48} r={36} className="fill-card" {...INK} />
      <path d="M48 48 V26" {...INK} />
      <line
        data-hand
        x1={48}
        y1={48}
        x2={48}
        y2={18}
        strokeWidth={3}
        strokeLinecap="round"
        className="stroke-primary"
      />
      <circle cx={48} cy={48} r={4} className="fill-primary" />
    </Drawing>
  )
}
