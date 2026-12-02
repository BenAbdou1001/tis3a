import { Link, Stack } from 'expo-router'
import { Text } from 'react-native'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Screen } from '@/shared/components/common/Screen'

export default function NotFound() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'غير موجود' }} />
      <EmptyState
        title="الصفحة غير موجودة"
        action={
          <Link href="/" className="text-primary">
            <Text className="text-primary">العودة إلى الرئيسية</Text>
          </Link>
        }
      />
    </Screen>
  )
}
