import type { Swatch } from '@tis3a/contracts'

// Whole class names, so Tailwind sees them: `bg-swatch-*` comes from the `--swatch-*` tokens in globals.css.
export const SWATCH_BG: Readonly<Record<Swatch, string>> = {
  violet: 'bg-swatch-violet',
  slate: 'bg-swatch-slate',
  ochre: 'bg-swatch-ochre',
  rose: 'bg-swatch-rose',
  forest: 'bg-swatch-forest',
  teal: 'bg-swatch-teal',
  brick: 'bg-swatch-brick',
  khaki: 'bg-swatch-khaki',
}

// An outline in the swatch (a forgiven rest day on the heatmap).
export const SWATCH_RING: Readonly<Record<Swatch, string>> = {
  violet: 'ring-swatch-violet',
  slate: 'ring-swatch-slate',
  ochre: 'ring-swatch-ochre',
  rose: 'ring-swatch-rose',
  forest: 'ring-swatch-forest',
  teal: 'ring-swatch-teal',
  brick: 'ring-swatch-brick',
  khaki: 'ring-swatch-khaki',
}

// Text on a swatch fill, at least 4.5:1 in both themes: `card` is white in light and near-black in dark; ochre and
// khaki are too light for white in light mode, so they take the ink there.
export const SWATCH_TEXT: Readonly<Record<Swatch, string>> = {
  violet: 'text-card',
  slate: 'text-card',
  ochre: 'text-foreground dark:text-card',
  rose: 'text-card',
  forest: 'text-card',
  teal: 'text-card',
  brick: 'text-card',
  khaki: 'text-foreground dark:text-card',
}

// Text on a swatch let through at three quarters or so (a habit's third week): the ink in both themes.
export const SWATCH_MID_TEXT = 'text-foreground dark:text-card'

// A pale fill for an area's panel or tile (Today): text on it stays `foreground`.
export const SWATCH_SOFT: Readonly<Record<Swatch, string>> = {
  violet: 'bg-swatch-violet/10',
  slate: 'bg-swatch-slate/10',
  ochre: 'bg-swatch-ochre/10',
  rose: 'bg-swatch-rose/10',
  forest: 'bg-swatch-forest/10',
  teal: 'bg-swatch-teal/10',
  brick: 'bg-swatch-brick/10',
  khaki: 'bg-swatch-khaki/10',
}

// The swatch as a graphic drawn in `currentColor` (the timer's ring). Never for text.
export const SWATCH_INK: Readonly<Record<Swatch, string>> = {
  violet: 'text-swatch-violet',
  slate: 'text-swatch-slate',
  ochre: 'text-swatch-ochre',
  rose: 'text-swatch-rose',
  forest: 'text-swatch-forest',
  teal: 'text-swatch-teal',
  brick: 'text-swatch-brick',
  khaki: 'text-swatch-khaki',
}

// The page of an area and its open tab (Week). Mixed into the card, not see-through: over the page's own ground it greys.
export const SWATCH_PAGE: Readonly<Record<Swatch, string>> = {
  violet: 'bg-[color-mix(in_oklab,var(--swatch-violet)_16%,var(--card))]',
  slate: 'bg-[color-mix(in_oklab,var(--swatch-slate)_16%,var(--card))]',
  ochre: 'bg-[color-mix(in_oklab,var(--swatch-ochre)_16%,var(--card))]',
  rose: 'bg-[color-mix(in_oklab,var(--swatch-rose)_16%,var(--card))]',
  forest: 'bg-[color-mix(in_oklab,var(--swatch-forest)_16%,var(--card))]',
  teal: 'bg-[color-mix(in_oklab,var(--swatch-teal)_16%,var(--card))]',
  brick: 'bg-[color-mix(in_oklab,var(--swatch-brick)_16%,var(--card))]',
  khaki: 'bg-[color-mix(in_oklab,var(--swatch-khaki)_16%,var(--card))]',
}

// The ground of an area's own card and its chip (Insights): solid, so what is drawn on it can be the swatch itself.
export const SWATCH_CARD: Readonly<Record<Swatch, string>> = {
  violet: 'bg-[color-mix(in_oklab,var(--swatch-violet)_28%,var(--card))]',
  slate: 'bg-[color-mix(in_oklab,var(--swatch-slate)_28%,var(--card))]',
  ochre: 'bg-[color-mix(in_oklab,var(--swatch-ochre)_28%,var(--card))]',
  rose: 'bg-[color-mix(in_oklab,var(--swatch-rose)_28%,var(--card))]',
  forest: 'bg-[color-mix(in_oklab,var(--swatch-forest)_28%,var(--card))]',
  teal: 'bg-[color-mix(in_oklab,var(--swatch-teal)_28%,var(--card))]',
  brick: 'bg-[color-mix(in_oklab,var(--swatch-brick)_28%,var(--card))]',
  khaki: 'bg-[color-mix(in_oklab,var(--swatch-khaki)_28%,var(--card))]',
}

// Work done, as a filled cell (Week's calendar): text on it stays `foreground`.
export const SWATCH_FILL: Readonly<Record<Swatch, string>> = {
  violet: 'bg-swatch-violet/25',
  slate: 'bg-swatch-slate/25',
  ochre: 'bg-swatch-ochre/25',
  rose: 'bg-swatch-rose/25',
  forest: 'bg-swatch-forest/25',
  teal: 'bg-swatch-teal/25',
  brick: 'bg-swatch-brick/25',
  khaki: 'bg-swatch-khaki/25',
}

// Work planned, as an outlined cell (Week's calendar).
export const SWATCH_LINE: Readonly<Record<Swatch, string>> = {
  violet: 'border-swatch-violet/50',
  slate: 'border-swatch-slate/50',
  ochre: 'border-swatch-ochre/50',
  rose: 'border-swatch-rose/50',
  forest: 'border-swatch-forest/50',
  teal: 'border-swatch-teal/50',
  brick: 'border-swatch-brick/50',
  khaki: 'border-swatch-khaki/50',
}
