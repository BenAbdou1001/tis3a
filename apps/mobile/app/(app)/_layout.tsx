import { Stack } from 'expo-router'

// Signed-in group. The auth + permission guard (redirect to the (auth) group) is added when auth is built.
export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false }} />
}
