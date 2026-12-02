import { Tabs } from 'expo-router'
import { useBrandColors } from '@/shared/lib/theme'

export default function TabsLayout() {
  const { lapis, muted, card, border } = useBrandColors()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: lapis,
        tabBarInactiveTintColor: muted,
        tabBarStyle: { backgroundColor: card, borderTopColor: border },
        tabBarLabelStyle: { fontFamily: 'Alexandria_500Medium' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'الرئيسية' }} />
      <Tabs.Screen name="settings" options={{ title: 'الإعدادات' }} />
    </Tabs>
  )
}
