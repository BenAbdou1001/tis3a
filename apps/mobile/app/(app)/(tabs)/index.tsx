import { Text, View } from 'react-native'
import { BrandMark } from '@/shared/components/common/BrandMark'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Screen } from '@/shared/components/common/Screen'

export default function Home() {
  return (
    <Screen>
      <View className="items-center gap-2 py-8">
        <BrandMark size={72} label="تسعة" />
        <Text className="font-bold text-3xl text-foreground">تسعة</Text>
        <Text className="text-muted-foreground">مُتّسَعٌ لما يهمّ.</Text>
      </View>
      <EmptyState
        title="لا شيء هنا بعد"
        description="تظهر الميزات هنا عند إضافتها."
      />
    </Screen>
  )
}
