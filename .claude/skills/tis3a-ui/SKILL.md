---
name: tis3a-ui
description: The tis3a brand kit applied to web and mobile UI in short form: tokens, swatches, typography, the mark and the nine ring, RTL, copy tone. Use when building or reviewing any screen.
---

# tis3a UI (short form)

Full rules: [ui-brand](../../../guides/frontend/ui-brand.md), [i18n-rtl](../../../guides/frontend/i18n-rtl.md), [mobile ui](../../../guides/mobile/ui.md).
**Layout, states and hierarchy follow the Miqat prototype** (`docs/prototype`); **colours, type and graphics follow the brand** (`docs/brand`).

- Places: Today, Week, Insights as tabs (pills on web, tab bar on mobile); Settings and Sign out under the avatar; wrap-up as a flow.
- Spacing and type scale from the prototype: page title 28/500, card title 16/500, page gap 24, card padding 24, rows 44, primary 44.

- Colours by token only: paper/ink surfaces, white/ink2 cards, fog/mute secondary, **lapis `#2F45E0` is the only accent** (primary action,
  focus, active state, the mark's dot). No gradients, glows or coloured shadows. No literals, no `dark:` overrides.
- Eight swatches (violet, slate, ochre, rose, forest, teal, brick, khaki) colour **areas and habits only** (dots, bars, blocks, heatmaps).
- Empty states are muted; a habit that missed its time and the late mark use the warning token (as in the prototype); never red for
  a miss. Red only for destructive buttons and form errors.
- Type: Alexandria for text; Geist Mono (`font-num`) for times, durations, counters, isolated LTR.
- Shape: 16 px cards, 8 px controls, pill chips; 24 px page gap and card padding; rows ≥ 44 px; one primary button per card/screen.
- Graphics: `BrandMark`/`BrandLockup`, `NineRing` (points and progress, "N من 9"), `PrayerClock` on the close/share card.
- RTL: logical classes (`ms`, `pe`, `start`, `text-start`), flip directional icons only.
- States: skeleton (pending), catalogue message + retry (error), calm sentence + next action (empty).
- Feedback: one toast at a time (2.4 s / 5 s with Undo); dirty dialogs ask before closing.
- Copy: Arabic, short, calm, no exclamation marks, no blame, glossary in [i18n-rtl](../../../guides/frontend/i18n-rtl.md).

Community skills for depth (the brand wins): `shadcn`, `tailwind-design-system`, `web-design-guidelines`, `frontend-design`,
`accessibility`, `expo-native-ui`, `expo-design-system`.
