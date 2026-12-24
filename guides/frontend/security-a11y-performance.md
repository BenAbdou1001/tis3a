# Security, accessibility, performance

## 1. Security

- Tokens never reach JavaScript: the API sets httpOnly cookies; the app reads only the `tis3a_csrf` cookie to echo it in `x-csrf-token`.
- No `dangerouslySetInnerHTML` except the theme init script in `src/routes/__root.tsx`. Notes, task titles and area names render as text.
- External links: `rel="noopener noreferrer"`. The only third-party origins are the API, Google sign-in, Sentry and PostHog (C0.2).
- The service worker (`public/sw.js`) handles push and notification clicks only; it caches nothing that belongs to a user.
- Errors shown to users come from the catalogue; raw server messages and stack traces are never rendered.

## 2. Accessibility (NFR-13, NFR-14) — WCAG 2.2 AA

| Area         | Rule                                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| Keyboard     | every action reachable and operable; visible lapis focus ring; logical order matching the RTL visual order       |
| Names        | every control labelled; icon buttons have `aria-label`; the mark has `title="تسعة"` only when it stands alone    |
| Live regions | toasts, the finish question and timer start/stop announced politely; the timer is **not** announced every second |
| Dialogs      | focus trapped and restored; Escape closes (with the dirty guard)                                                 |
| Contrast     | text ≥ 4.5:1, large text and UI parts ≥ 3:1, in light and dark (tested in `tests/shared/styles`)                 |
| Targets      | ≥ 44 × 44 px for primary controls; steppers and toggles too                                                      |
| Motion       | `prefers-reduced-motion` stops the pulsing timer dot and transitions                                             |
| Visuals      | every chart, ring, grid and heatmap has a text alternative (summary line or table)                               |
| Language     | `lang="ar"`; Latin fragments in `font-num` or `<bdi>`                                                            |

## 3. Performance (NFR-02)

| Metric (mid-range phone, 4G) | Budget   |
| ---------------------------- | -------- |
| LCP                          | < 2.5 s  |
| INP                          | < 200 ms |
| CLS                          | < 0.1    |

- Today and Week render from one request each, prefetched in the loader (SSR).
- Fonts are self-hosted variable fonts (`@fontsource-variable/alexandria`, `@fontsource-variable/geist-mono`) with `font-display: swap`.
- Skeletons have the final size; images and rings have explicit dimensions.
- Heavy views (Insights, the year of a habit, the 30-day time log) are code-split by route and render only what is visible.
- The timer ticks once per second in one shared clock (`useNow`), not one interval per component.

Related: [ui-brand](ui-brand.md), [react](react.md). Community depth: skills `accessibility`, `web-design-guidelines`, `security-and-hardening`.
