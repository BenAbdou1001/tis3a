import { useColorScheme } from 'react-native'
import { BRAND } from '@/shared/styles/tokens'

export function useBrandColors() {
  const dark = useColorScheme() === 'dark'
  return {
    dark,
    ink: dark ? BRAND.paper : BRAND.ink,
    background: dark ? BRAND.ink : BRAND.paper,
    card: dark ? BRAND.ink2 : '#FFFFFF',
    border: dark ? BRAND.lineDark : BRAND.line,
    muted: BRAND.mute,
    lapis: BRAND.lapis,
  }
}
