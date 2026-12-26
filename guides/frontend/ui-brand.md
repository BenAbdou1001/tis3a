# UI and brand

Two sources, two jobs:

| Source                                                | Decides                                                                                                                                                   |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The Miqat prototype** (`docs/prototype`, read-only) | the **UI/UX directive**: which screens exist, their layout and order, information hierarchy, states, interactions, copy structure, spacing and type scale |
| **The tis3a brand kit** (`docs/brand`)                | the **visual identity**: colours, fonts, logo, graphics, tone of voice                                                                                    |

Build every screen as the prototype lays it out, dressed in the tis3a brand. Components are **shadcn/ui** on Tailwind v4, themed by the
tokens in `apps/web/src/shared/styles/globals.css`. Generic advice in the vendored `shadcn`, `frontend-design`, `tailwind-design-system`
and `web-design-guidelines` skills applies only where the prototype and this guide are silent.

## UI directive (from the prototype)

- **Places**: Today, Week, Insights (centered pill tabs in the top bar); Settings and Sign out under the avatar menu; the wrap-up is a flow
  opened from Week (and from a Today card on the last day of the week). Web and mobile have the same places.
- **Account menu** (web): four rows with an icon, the current choice at their end. The theme opens pictures of the themes under its
  row and keeps the menu open; the language opens a small menu beside it, on the side with room (under its row on small screens).
- **Settings** (web): three tabs, each with its address (`?section=`): the day and its prayers, the areas with the habits and
  the week, the account and the app. Cards stand in pairs of one height. The day is the five prayers as columns: a block is a
  button that switches between focus and rest, and each prayer has its reminder switch.
- **One system**: every card has the same chrome; one primary action per card; secondary actions outline or ghost.
- **States are designed, not improvised**: each screen issue lists the states the prototype verified (`docs/prototype/check-flows.mjs`).
- **Desktop ≥ 1024 px**: main column + 340 px side column. **Phones**: one column in the order the issue gives;
  no horizontal scroll from 320 px.
- **Today is the owner's exception** (the "work desk", December 2026): the day by prayers in a 22rem column first, then the timer card
  with the areas as coloured panels under it, and notes beside habits at the foot. On desktop the cards fill the window height (up to
  60rem) and end on one line: the timer and the day rows take the spare height, long lists scroll inside their card. Phones: timer, day,
  notes, habits. The areas lead, tasks are optional; no area is ever chosen for the user, and the page must work with nothing filled in.
  Streaks are shown in Insights, not here. A block opens its panel beside its row (a bottom sheet on phones), so the day stays
  in view while it changes.
- **Week is the owner's exception too** (December 2026): one page with a tab for the whole week, then one per area; the open tab and
  its page are one surface (`card` for the week, the area's swatch mixed into it for an area). On it: the nine points as a ring, what
  is left and how to reach it, the goal or the area's tasks, and notes as paper slips. Three tasks and three notes show, clamped; the
  rest is in a list at the end side (full screen on phones). Under it, in their own cards and without titles: the calendar (days by
  blocks, done filled, planned outlined) and the habit chains. The rebalance
  takes the place of the page and offers every active area, in the plan or not. The wrap-up shows on the last day, or while
  last week is still open (never wrapped up), and then it is the one primary button.
- **Planning the week follows Week** (December 2026), on `/plan` and as the last step of the wrap-up: the nine points as a big ring
  beside one band per area, then the goal as one large line and its tasks as chips; the tasks still open; the calendar (days by
  blocks), which changes with every point; the habits. One bar stays in reach at the bottom: it says the next thing to do and
  holds the one primary button. Goal tasks, open tasks and habits are optional, and the page must work with no area yet.
- **A calendar of the week** (Week and planning) has one column per block, so the time before a prayer is never mixed with the time
  after it. A prayer is a line with its name and hour, between its two blocks. Phones show one day, chosen by its name; no map of
  colours.
- **Insights is the owner's exception as well** (December 2026): a row of small cards to choose from (name chips on phones, where the
  open card can also be swiped), then the open card beside a white panel with the story behind it and one share button. One control
  sets the period for everything. Each card has one picture: bands per area, bars, arches for the prayer periods; no rings, no
  progress bars, no grids of coloured cells for areas. Under it the habits: a tab per habit joined to its tinted panel, with the
  running streak, four facts and a map by weeks. It must read well for a month, three months and a year, and in a first week.
- When an issue and the prototype disagree on layout, the issue wins only if it says so explicitly; otherwise follow the prototype and
  report the difference.

## 1. The idea behind the brand

"مُتّسَعٌ لما يهمّ" (make room for what matters). Nine is the whole system: 9 points a week, the nine-segment ring, the 9/9 mark whose head
is the week in nine slices. The product is calm: few colours, much paper, one accent. Nothing shouts, nothing blames.

## 2. Colour tokens

| Token                          | Light                                 | Dark                    | Use                                                            |
| ------------------------------ | ------------------------------------- | ----------------------- | -------------------------------------------------------------- |
| `background`                   | paper `#F3F1EC`                       | ink `#0E0E10`           | the page                                                       |
| `card`                         | `#FFFFFF`                             | ink2 `#18181B`          | cards                                                          |
| `popover`                      | `#FFFFFF`                             | `#232328`               | what floats: menus, panels, dialogs, sheets, the guide bar     |
| `foreground`                   | ink                                   | paper                   | text                                                           |
| `muted` / `muted-foreground`   | fog `#DAD7CF` / mute `#6B6A66`        | `#2A2A2F` / `#8C8B90`   | tracks, secondary text                                         |
| `border`                       | line `#E3E0D8`                        | `#2A2A2F`               | separators                                                     |
| `primary`                      | lapis `#2F45E0`                       | lapis                   | the one primary action, focus ring, active nav, the mark's dot |
| `accent` / `accent-foreground` | lapis-l `#E4E7FC` / lapis-d `#1F2FA8` | lapis-g `#8D9BFF` / ink | selected chips, highlighted text                               |
| `sidebar`                      | ink                                   | `#050506`               | dark rails (when used)                                         |
| `destructive`                  | `#C81E1E`                             | `#EF4444`               | delete buttons only                                            |

- **Depth is a step of tone, not a shadow**: page, card, then what floats above the cards. What floats takes `popover`, never `card`;
  in dark its lines and `muted` fills get one step lighter by themselves (`globals.css`). A panel inside a card goes back to
  `background` or takes the area's tint.
- **Blue text** is `text-primary`: lapis in light, lapis-g `#8D9BFF` in dark, where lapis is too dark to read. Fills stay lapis.
- **Lapis is the only accent.** No second brand colour, no gradients, no glows, no coloured shadows.
- **Swatches** (`--swatch-violet`, `slate`, `ochre`, `rose`, `forest`, `teal`, `brick`, `khaki`) colour **areas and habits only**: dots,
  bars, time-log blocks, heatmap ramps. Never text, never buttons, never page chrome. On Today an area's panel and row take its pale
  tint (`SWATCH_SOFT`) and the running ring its colour (`SWATCH_INK`); the text on them stays `foreground`.
- Empty days and unplanned time use `muted`. A habit that **missed its time** ("فات وقتها · أنجزها اليوم") and the **late** mark (a
  check with a small amber dot) use the `warning` token, as in the prototype. Red never marks a miss: it exists only on destructive
  buttons and form errors.
- Classes use tokens (`bg-card`, `text-muted-foreground`); colour literals and `dark:` colour overrides are refused by
  `apps/web/scripts/check-architecture.mjs`.

## 3. Typography

- **Alexandria** (variable) for everything; **Geist Mono** (`font-num`) for every clock time and timer; durations and counts in Alexandria.
- Scale (the prototype's): page title 28/500, card title 16/500, body 16, secondary 14, captions 12; the running timer 44 px mono;
  big figures (hours focused, streak) 32–40 px weight 500.
- Latin brand line "TIS3A — MAKE ROOM FOR WHAT MATTERS" only on the landing page, in `font-num`, tracking 0.3em.

## 4. Shape and space

- Spacing (the prototype's): page gap 24, card padding 24 (20 under 640 px), section gap inside a card 16, row min-height 44.
- Buttons: the one primary action per card 44 px high; secondary 36 px with a 44 px hit area; icon buttons 40–44 px.
- Radius: cards and dialogs 16 px, controls 8 px, tabs and chips pill.
- Borders 1 px `border`; every card the same chrome; shadows only on dialogs, popovers and the active tab pill (neutral).

## 5. Brand graphics

| Graphic                     | Component                                                                 | Use                                                                   |
| --------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| The mark (9 with lapis dot) | `BrandMark`, `BrandLockup` (`src/shared/components/common/BrandMark.tsx`) | top bar, landing, auth pages, empty states (small)                    |
| The nine-segment ring       | `NineRing`                                                                | points (filled = points), plan progress, rank display; label "N من 9" |
| The day sky                 | `DaySky`, colours `SKY_TONES`                                             | the close and the first minute: an arc from Fajr to Isha              |
| The desk at the window      | `sceneSvg` (`common/render` on the API)                                   | the share image only                                                  |
| Halftone dot field          | landing page only (W0.6)                                                  | marketing only                                                        |

The mark is never recoloured except: ink on light, paper on dark, white on lapis. Its dot is always lapis.

## 6. shadcn components

- Added only with the pinned CLI: `pnpm --filter @tis3a/web exec shadcn add <name>`. Never `shadcn init`, `apply` or `--preset` (the
  guard asks; the brand theme is fixed). Never hand-edit files in `src/shared/components/ui`.
- Variants: one `default` (lapis) button per card, `outline` for secondary actions, `ghost` for icon buttons and tertiary actions,
  `destructive` only to delete. Sizes: primary 44 px high, secondary 36 px with a 44 px hit area.
- Composites in `src/shared/components/common`: `Stepper`, `Segmented`, `SwatchPicker`, `NineRing`, `Dot`, `PageHeader`, `EmptyState`,
  `ConfirmDialog`, `Pager`, `DataTable`, `ThemeToggle`, `ErrorBoundary`, field components ([forms-and-tables](forms-and-tables.md)).
- Icons: `lucide-react`, 16 px inline / 20 px in buttons, `aria-hidden` when next to text; directional icons flip in RTL.

## 7. Feedback

- Toasts (sonner via `src/shared/components/ui/sonner.tsx`): one at a time, 2.4 s; 5 s with an action (Undo); announced politely.
- Dialogs with edits ask "تجاهل التغييرات؟" before closing (`useDirtyGuard`).
- Loading = skeletons shaped like the content; no full-page spinners; no layout shift. Build them from `Skeleton`, `RowsSkeleton`,
  `CardSkeleton` and `RingSkeleton`, inside one `<output aria-busy="true">`; the wave through them comes with it.
- Motion: one curve and four times, the tokens of `src/shared/styles/motion.css`: `--motion-quick` (180 ms: a press, a colour),
  `--motion-move` (340 ms: what opens, shifts or swaps), `--motion-large` (460 ms: a dialog, a sheet), `--motion-leave` (220 ms: every
  exit, along the way it came). No bounce, no other curve or time in a component. The running-timer dot pulses; everything is static
  under `prefers-reduced-motion`. That file reaches every button, checkbox, switch, menu, dialog and error message by itself; do not
  add a press or an entrance per component. For the rest: `glide` on a row of choices (its chosen surface slides), `Collapse` for what a
  row opens under it, `useSmoothHeight` on a box whose content is replaced by something taller or shorter, `useListMotion` on a list
  whose rows come and go, `useReplay` on content that changes in place. Figures being read do not move.
  Signing in and the pages of the first week fade into each other (`viewTransition: true` on those navigations only). Films, about
  4 s, skippable, with their own times, only for moments that happen once a day or less: the closing sky (`use-day-film.ts`), the
  first morning and the return after days away (`use-morning-film.ts`) and the first day (`use-first-day.ts`).

## 8. Copy tone

Short, calm, second person, no exclamation marks, no blame, no scores ("لم تُسجَّل جلسات اليوم بعد" — not "لم تعمل اليوم").
The glossary is in [i18n-rtl](i18n-rtl.md).

Related: [i18n-rtl](i18n-rtl.md), [security-a11y-performance](security-a11y-performance.md), [react](react.md).
Community depth: skills `shadcn`, `tailwind-design-system`, `web-design-guidelines`, `frontend-design`, `accessibility`.
