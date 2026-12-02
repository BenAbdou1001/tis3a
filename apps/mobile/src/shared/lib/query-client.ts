import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query'
import { AppState, Platform } from 'react-native'
import type { AppStateStatus } from 'react-native'

// React Native has no window focus/online events: wire TanStack Query to AppState instead.
// onlineManager stays on its default until a network-state source (e.g. expo-network) is chosen.
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 2 } },
  })
}

export function subscribeAppFocus() {
  const onChange = (status: AppStateStatus) => {
    if (Platform.OS !== 'web') {
      focusManager.setFocused(status === 'active')
    }
  }
  const subscription = AppState.addEventListener('change', onChange)
  return () => subscription.remove()
}

export { onlineManager }
