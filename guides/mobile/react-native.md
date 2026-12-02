# React Native

Everything in [frontend react](../frontend/react.md) and [frontend typescript](../frontend/typescript.md) applies. This guide adds what
is different on a phone.

## 1. Primitives and layout

- Text only inside `<Text>`; never a bare string in a `<View>`. Use the shared `Text` primitive (font, colour, RTL alignment).
- Layout with flexbox via NativeWind classes; no absolute positioning except overlays (timer chip, toasts) and the time-log blocks.
- Every screen is wrapped in `Screen` (safe areas, background, padding, optional scroll). Never nest a vertical `ScrollView` inside
  another, nor a FlashList inside a ScrollView.
- `Pressable` for touch, with `accessibilityRole`, `accessibilityLabel`, `hitSlop` to reach 44 pt, and `android_ripple`/opacity feedback.

## 2. Lists

| Rows                                                           | Use                                                                |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| ≤ 20 fixed rows (blocks of a day, areas of a plan)             | `map` inside the screen                                            |
| long or unbounded (tasks, sessions of a range, search results) | `FlashList` with `keyExtractor` from ids and a stable `renderItem` |
| 365-day heatmap                                                | one `Svg` with computed rects, not 365 views                       |

## 3. Time and the app lifecycle

- The app can be suspended at any time. Anything time-based (Today's block, the timer readout, the prayer banner) recomputes from the
  clock when the app returns to the foreground (`useAppState` → `active`). Never rely on a `setInterval` having run in the background.
- TanStack Query refetches on foreground through `focusManager` wired to `AppState` (`src/shared/lib/query-client.ts`).
- No background tasks in the MVP; reminders arrive as server push notifications.

## 4. Platform differences

- Use `Platform.select` sparingly, inside shared components, never in features.
- Sheets: iOS `formSheet` modal presentation, Android modal; both through the shared `Sheet`.
- Keyboard: forms use `KeyboardAvoidingView` (`behavior="padding"` on iOS) and keep the submit button visible.
- Haptics (`expo-haptics`) only for start/stop and check-off, respecting the system setting.

## 5. Performance

- Keep JS work off the render path; heavy computations (heatmap, insights bars) are memoised on their input ids.
- Images via `expo-image`; SVG icons via lucide-react-native; brand marks via react-native-svg components.
- Measure before optimising (React DevTools profiler, Flashlight for FPS); see the vendored skill `react-native-best-practices`.

Related: [ui](ui.md), [state-management](state-management.md), [offline](offline.md).
Community depth: skills `vercel-react-native-skills`, `react-native-best-practices`, `expo-native-ui`.
