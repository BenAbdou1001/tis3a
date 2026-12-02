import '../global.css'
import {
  Alexandria_400Regular,
  Alexandria_500Medium,
  Alexandria_700Bold,
} from '@expo-google-fonts/alexandria'
import { GeistMono_500Medium } from '@expo-google-fonts/geist-mono'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useBrandColors } from '@/shared/lib/theme'
import { QueryProvider } from '@/integrations/tanstack-query/provider'
import { initObservability } from '@/integrations/observability'

initObservability()
void SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Alexandria_400Regular,
    Alexandria_500Medium,
    Alexandria_700Bold,
    GeistMono_500Medium,
  })
  const { dark, background } = useBrandColors()

  useEffect(() => {
    if (fontsLoaded) {
      void SplashScreen.hideAsync()
    }
  }, [fontsLoaded])

  if (!fontsLoaded) {
    return null
  }
  return (
    <SafeAreaProvider>
      <QueryProvider>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: background },
          }}
        />
      </QueryProvider>
    </SafeAreaProvider>
  )
}
