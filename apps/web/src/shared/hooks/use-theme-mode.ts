import { useEffect, useSyncExternalStore } from 'react'
import {
  applyThemeMode,
  getServerMode,
  getStoredMode,
  subscribeToThemeMode,
} from '@/shared/lib/theme'
import type { ThemeMode } from '@/shared/lib/theme'

// The stored theme choice; in System mode it also follows the OS while mounted.
export function useThemeMode(): ThemeMode {
  const mode = useSyncExternalStore(
    subscribeToThemeMode,
    getStoredMode,
    getServerMode,
  )

  useEffect(() => {
    if (mode !== 'auto') {
      return
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyThemeMode('auto')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode])

  return mode
}
