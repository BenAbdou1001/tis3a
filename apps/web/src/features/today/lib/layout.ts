// The grid of the Today page, shared with its skeleton.
// Phones: timer, day, then the rest. From `lg` the day stands beside them, over both rows.
// On desktop the cards reach the bottom of the window (7.5rem: top bar and margins), up to a comfortable height.
export const GRID =
  'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:min-h-[min(calc(100dvh-7.5rem),60rem)] lg:grid-rows-[1fr_auto]'
export const TOP = 'flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1'
export const DAY =
  'flex min-w-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1'
export const REST =
  'grid min-w-0 grid-cols-1 gap-6 lg:col-start-2 lg:row-start-2 md:grid-cols-2'
