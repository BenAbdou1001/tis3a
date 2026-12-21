# Language, RTL and formatting

tis3a ships in **Arabic, right-to-left** (decision D-06), with **English** (left-to-right) as a second language the user picks.
No i18n library: typed dictionaries plus `Intl`.

- The language is the `tis3a_locale` cookie (`ar` default, or `en`), read by `getLocale()` in `src/shared/lib/locale.ts` on the
  server (request header) and in the browser (`document.cookie`), so the first paint already has the right `lang` and `dir`.
- `setLocale()` stores the choice and reloads the page. The switch is in the account menu (signed in) and the `LanguageToggle`
  on the landing, auth and privacy pages.
- Never call `t()` at module scope: the server renders both languages, so a module-level label would freeze to one.

## 1. Strings

- Every visible string lives in `src/shared/i18n/ar.ts` (a nested `as const` object, the only file allowed Arabic text) and in
  `src/shared/i18n/en.ts` (typed `Catalogue`: the same keys, `tsc` rejects a missing or extra one). Read them with
  `t('today.focus.start')`; keys are typed.
- Interpolation: `t('week.hoursOfTarget', { done, target })` → `"{done} س / {target} س"`.
- Plurals with `Intl.PluralRules` of the current language (Arabic: zero, one, two, few, many, other; English: one, other):
  `t('sessions.count', { count })` picks the form. A `zero` form, when present, always wins for 0.
- Errors: `errors.<module>.<statusCodeKey>` with `errors.generic` as fallback.
- One glossary for the product (keep it identical in web and mobile):

| Concept                  | Arabic         | Notes            |
| ------------------------ | -------------- | ---------------- |
| focus point              | نقطة (9 نقاط)  | never "score"    |
| block                    | فترة           | e.g. "بعد الفجر" |
| session                  | جلسة           |                  |
| area                     | مجال           |                  |
| habit                    | عادة           |                  |
| Daily Close              | ختام اليوم     |                  |
| wrap-up                  | مراجعة الأسبوع |                  |
| rebalance                | إعادة التوازن  |                  |
| rest day (forgiven miss) | يوم راحة       | never "missed"   |

## 2. Numbers, times, dates

- Times are 24-hour `HH:MM` with **Latin digits** (as on the brand board), wrapped in `font-num` (Geist Mono, `direction: ltr;
unicode-bidi: isolate`) so they never reorder inside Arabic text.
- Durations: `formatDuration(90)` → `1 س 30 د` (Latin digits, Arabic unit letters).
- Dates: `Intl.DateTimeFormat` in the current language (`ar`, or `en-GB` for day-month order) with `numberingSystem: 'latn'`.
- All helpers live in `src/shared/lib/date.ts`; components never call `toLocaleString` directly.

## 3. RTL layout

- `<html lang dir>` follows the language (`ar`/`rtl`, `en`/`ltr`) in `src/routes/__root.tsx`.
- Use logical utilities only: `ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`,
  `rounded-s-*`. Physical `ml-*`, `mr-*`, `left-*`, `right-*`, `text-left`, `text-right` are not used.
- Direction-bearing icons (chevrons, arrows, "next") flip with `rtl:rotate-180`; clocks, rings and charts do not flip.
- Week grids run from the first day of the week at the start side (right). Bars grow from the start side.
- Mixed content (an English area name in Arabic text) needs no markup when it is its own element; inline, wrap it in `<bdi>`.

Related: [ui-brand](ui-brand.md), [naming-and-style](naming-and-style.md).
