import type { ReactNode } from 'react'

// The intro's drawings, in the brand's hand: ink outlines on the card colour, one colour detail each. `currentColor`
// is the ink, so they follow light and dark. Every drawing has its own job in its own scene; none repeats.
const INK = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function Drawing({
  children,
  className = 'size-full',
  viewBox = '0 0 48 48',
}: {
  children: ReactNode
  className?: string
  viewBox?: string
}) {
  return (
    <svg aria-hidden="true" viewBox={viewBox} className={className}>
      {children}
    </svg>
  )
}

/** Work: a briefcase. */
export function Briefcase() {
  return (
    <Drawing>
      <rect
        x={6}
        y={15}
        width={36}
        height={26}
        rx={5}
        className="fill-card"
        {...INK}
      />
      <path d="M18 15 V10 a3 3 0 0 1 3 -3 H27 a3 3 0 0 1 3 3 V15" {...INK} />
      <rect
        x={20}
        y={23}
        width={8}
        height={7}
        rx={2}
        className="fill-swatch-violet"
      />
    </Drawing>
  )
}

/** Study: an open book. */
export function OpenBook() {
  return (
    <Drawing>
      <path
        d="M24 13 C18 9 11 9 5 11 V39 C11 37 18 37 24 41 Z"
        className="fill-card"
        {...INK}
      />
      <path
        d="M24 13 C30 9 37 9 43 11 V39 C37 37 30 37 24 41 Z"
        className="fill-swatch-teal"
        {...INK}
      />
      <path d="M10 19 H18 M10 25 H18" {...INK} strokeWidth={2.4} />
    </Drawing>
  )
}

/** Sport: a running shoe. */
export function Shoe() {
  return (
    <Drawing>
      <path
        d="M6 34 V22 L14 16 L20 24 C26 26 34 27 40 29 a4 4 0 0 1 3 4 V36 H6 Z"
        className="fill-card"
        {...INK}
      />
      <path d="M6 36 H43" {...INK} />
      <path d="M17 21 L21 18 M20 25 L24 22" {...INK} strokeWidth={2.4} />
      <rect
        x={8}
        y={36}
        width={34}
        height={4}
        rx={2}
        className="fill-swatch-ochre"
      />
    </Drawing>
  )
}

/**
 * The sky over the day: an arc from Fajr to Isha that the sun travels (`data-sun` follows `#intro-arc`), and the moon
 * that comes out after it (`data-moon`).
 */
export function SkyArc() {
  return (
    <Drawing
      viewBox="0 0 320 90"
      className="h-20 w-full overflow-visible sm:h-24"
    >
      <path
        id="intro-arc"
        d="M10 86 Q160 -40 310 86"
        fill="none"
        strokeWidth={2}
        strokeDasharray="3 7"
        className="stroke-muted-foreground"
      />
      <g data-sun>
        <circle r={11} className="fill-primary" />
        {Array.from({ length: 8 }, (_, ray) => (
          <line
            key={ray}
            x1={0}
            y1={-16}
            x2={0}
            y2={-20}
            transform={`rotate(${ray * 45})`}
            strokeWidth={2.4}
            strokeLinecap="round"
            className="stroke-primary"
          />
        ))}
      </g>
      <path
        data-moon
        d="M296 30 a12 12 0 1 0 12 16 a9 9 0 1 1 -12 -16 Z"
        className="fill-foreground"
      />
    </Drawing>
  )
}

/** The record of work: a notebook whose lines write themselves (`data-line` strokes draw in). */
export function Notebook() {
  return (
    <Drawing viewBox="0 0 96 96" className="size-24 shrink-0 sm:size-28">
      <rect
        x={18}
        y={10}
        width={62}
        height={78}
        rx={6}
        className="fill-card"
        {...INK}
      />
      {[24, 40, 56, 72].map((y) => (
        <circle
          key={y}
          cx={18}
          cy={y}
          r={3.5}
          className="fill-card"
          {...INK}
          strokeWidth={2.4}
        />
      ))}
      {[28, 40, 52, 64].map((y, index) => (
        <path
          key={y}
          data-line
          d={`M30 ${y} H${index === 3 ? 54 : 70}`}
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={0}
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          className="stroke-swatch-teal"
        />
      ))}
      <path
        data-pen
        d="M64 78 L84 58 L90 64 L70 84 L62 86 Z"
        className="fill-primary"
        {...INK}
        strokeWidth={2.4}
      />
    </Drawing>
  )
}

/** The place: a globe of meridians and a pin that drops onto it (`data-pin`, `data-ripple`). */
export function PlaceArt() {
  return (
    <Drawing viewBox="0 0 120 120" className="size-28 sm:size-32">
      <circle cx={60} cy={66} r={40} className="fill-card" {...INK} />
      <ellipse cx={60} cy={66} rx={16} ry={40} {...INK} strokeWidth={2.4} />
      <path d="M22 54 H98 M22 78 H98" {...INK} strokeWidth={2.4} />
      <ellipse
        data-ripple
        cx={60}
        cy={58}
        rx={12}
        ry={4}
        fill="none"
        strokeWidth={2.4}
        className="stroke-primary"
      />
      <g data-pin>
        <path
          d="M60 58 C50 44 46 38 46 30 a14 14 0 0 1 28 0 C74 38 70 44 60 58 Z"
          className="fill-primary"
        />
        <circle cx={60} cy={30} r={5} className="fill-primary-foreground" />
      </g>
    </Drawing>
  )
}
