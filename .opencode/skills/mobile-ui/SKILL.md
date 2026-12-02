---
name: mobile-ui
description: tis3a mobile UI with NativeWind and react-native-reusables: tokens from global.css, raw colours via useBrandColors, fonts, RTL, safe areas, accessibility, Dynamic Type. Use for any mobile UI work.
---

# Mobile UI (short form)

Full rules: [mobile ui](../../../guides/mobile/ui.md), [forms](../../../guides/mobile/forms.md), brand in [ui-brand](../../../guides/frontend/ui-brand.md).

- Primitives from react-native-reusables (CLI) in `src/shared/components/ui`; composites in `src/shared/components/common`.
- Classes from tokens (`bg-background`, `text-muted-foreground`, `bg-primary`); raw colours only via `useBrandColors()` for SVG and
  navigation; no literals in `.tsx`.
- Fonts: Alexandria 400/500/700, Geist Mono 500 for numbers; Dynamic Type stays on (layouts survive 200 %).
- RTL forced; `start`/`end` styles; flip directional icons only.
- `Screen` for safe areas; one primary (48 pt) action per screen; 44 pt targets with `hitSlop`.
- `accessibilityRole`/`Label`/`State` on every control; charts have spoken summaries; Reduce Motion stops pulses.

Community depth: `expo-native-ui`, `expo-design-system`, `vercel-react-native-skills`.
