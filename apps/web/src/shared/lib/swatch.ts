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
