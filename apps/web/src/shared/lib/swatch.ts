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
