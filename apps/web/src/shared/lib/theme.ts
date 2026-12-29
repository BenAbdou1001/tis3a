import { canAnimate, EASE_OUT, LARGE_MS } from './animate'

export type ThemeMode = 'light' | 'dark' | 'auto'

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'auto'
}

const STORAGE_KEY = 'theme'
const listeners = new Set<() => void>()

export function getStoredMode(): ThemeMode {
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return stored === 'light' || stored === 'dark' || stored === 'auto'
    ? stored
    : 'auto'
}

export function getServerMode(): ThemeMode {
  return 'auto'
}

const isDark = (mode: ThemeMode) =>
  mode === 'dark' ||
  (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)

export function applyThemeMode(mode: ThemeMode) {
  const dark = isDark(mode)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}

/** A change of colours opens in a circle from the control pressed; where it cannot, it is there at once. */
function reveal(change: () => void, from: Element | null) {
  const root = document.documentElement
  if (typeof document.startViewTransition !== 'function' || !canAnimate()) {
    change()
    return
  }
  const box = from && from !== document.body ? from : null
  const rect = box?.getBoundingClientRect()
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
  const y = rect ? rect.top + rect.height / 2 : 0
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  )
  // Keeps the sign-in fade of motion.css off this transition.
  root.classList.add('theme-reveal')
  const transition = document.startViewTransition(change)
  void transition.ready
    .then(() =>
      root.animate(
        {
          clipPath: [
            `circle(0 at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: LARGE_MS,
          easing: EASE_OUT,
          pseudoElement: '::view-transition-new(root)',
        },
      ),
    )
    // Skipped (a hidden tab, a second press): the theme is applied all the same.
    .catch(() => undefined)
  void transition.finished.finally(() => root.classList.remove('theme-reveal'))
}

/** `from` is the control the circle opens from; the focused one by default. */
export function setThemeMode(
  mode: ThemeMode,
  from: Element | null = document.activeElement,
) {
  window.localStorage.setItem(STORAGE_KEY, mode)
  const change = () => {
    applyThemeMode(mode)
    listeners.forEach((listener) => listener())
  }
  if (isDark(mode) === document.documentElement.classList.contains('dark')) {
    change()
    return
  }
  reveal(change, from)
}

export function subscribeToThemeMode(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Inline in <head> so the stored choice applies before first paint.
export const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('${STORAGE_KEY}');var m=(s==='light'||s==='dark')?s:'auto';var d=m==='dark'||(m==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'}catch(e){}})();`
