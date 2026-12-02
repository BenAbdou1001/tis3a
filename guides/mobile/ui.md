# Mobile UI

The brand rules are the web ones ([frontend ui-brand](../frontend/ui-brand.md)): same tokens, swatches, typography, graphics and copy
tone. This guide covers how they are applied in React Native.

## 1. Tokens

- `apps/mobile/global.css` declares the tokens as RGB triplets for light and (under `prefers-color-scheme: dark`) dark;
  `apps/mobile/tailwind.config.js` maps them to classes (`bg-background`, `text-muted-foreground`, `bg-primary`).
- Raw colours for places that cannot take a class (SVG strokes, navigation chrome, status bar) come from
  `src/shared/styles/tokens.ts` through `useBrandColors()`; never a literal in a component (**checked**).
- Theme: system by default; the Settings choice sets NativeWind's `colorScheme`.

## 2. Components

- Primitives from **react-native-reusables**, added with its CLI into `src/shared/components/ui`, never hand-edited.
- Composites in `src/shared/components/common`: `Screen`, `Header` (lockup + timer chip + quick add), `BrandMark`, `NineRing`, `Stepper`,
  `Segmented`, `SwatchPicker`, `Dot`, `EmptyState`, `Sheet`, `ConfirmSheet`, `OfflineBanner`, `Toast`, field components ([forms](forms.md)).
- Buttons: one primary (lapis, 48 pt high) per screen; secondary outline; icon buttons ghost with `accessibilityLabel`.

## 3. Typography

- Fonts loaded in `app/_layout.tsx`: Alexandria 400/500/700 (`font-sans`, `font-medium`, `font-bold`) and Geist Mono 500 (`font-mono`).
- Dynamic Type is respected (`allowFontScaling` stays on); layouts must survive 200 % text (M6.2).
- Times, durations and counters use `font-mono` with LTR isolation inside Arabic text.

## 4. RTL

- RTL is forced (`I18nManager.forceRTL(true)` once on first launch, `extra.supportsRTL`/`forcesRTL` in `app.config.ts`).
- Use `start`/`end` (`ps-4`, `me-2`, `text-start`); flip directional icons; never flip rings, clocks or charts.

## 5. Accessibility

`accessibilityRole`, `accessibilityLabel`, `accessibilityState` on every control; 44 pt targets (`hitSlop`); "Reduce Motion" stops the
timer pulse; VoiceOver/TalkBack read charts through summaries.

Related: [react-native](react-native.md), [forms](forms.md). Community depth: skills `expo-native-ui`, `expo-design-system`,
`vercel-react-native-skills`.
