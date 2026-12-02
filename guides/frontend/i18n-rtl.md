# Language, RTL and formatting

tis3a ships in **Arabic, right-to-left** (decision D-06). Strings are externalised so English and French can follow without touching
components. No i18n library: a typed dictionary plus `Intl`.

## 1. Strings

- Every visible string lives in `src/shared/i18n/ar.ts` (a nested `as const` object) and is read with `t('today.focus.start')`.
  Keys are typed: a missing key fails `tsc`.
- Interpolation: `t('week.hoursOfTarget', { done, target })` → `"{done} س / {target} س"`.
- Plurals with `Intl.PluralRules('ar')` (zero, one, two, few, many, other): `t('sessions.count', { count })` picks the form.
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
- Dates: `Intl.DateTimeFormat('ar', { numberingSystem: 'latn', weekday: 'long', day: 'numeric', month: 'long' })`.
- All helpers live in `src/shared/lib/date.ts`; components never call `toLocaleString` directly.

## 3. RTL layout

- `<html lang="ar" dir="rtl">` is set in `src/routes/__root.tsx`.
- Use logical utilities only: `ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`,
  `rounded-s-*`. Physical `ml-*`, `mr-*`, `left-*`, `right-*`, `text-left`, `text-right` are not used.
- Direction-bearing icons (chevrons, arrows, "next") flip with `rtl:rotate-180`; clocks, rings and charts do not flip.
- Week grids run from the first day of the week at the start side (right). Bars grow from the start side.
- Mixed content (an English area name in Arabic text) needs no markup when it is its own element; inline, wrap it in `<bdi>`.

Related: [ui-brand](ui-brand.md), [naming-and-style](naming-and-style.md).
