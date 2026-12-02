import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { cn } from '@/shared/lib/utils'

interface ScreenProps {
  children: ReactNode
  /** Scrollable content (default) or a fixed layout for lists that scroll themselves (FlashList). */
  scroll?: boolean
  className?: string
}

/** Every screen's frame: safe areas, brand background, page padding. */
export function Screen({ children, scroll = true, className }: ScreenProps) {
  const body = (
    <View className={cn('flex-1 gap-4 p-4', className)}>{children}</View>
  )
  return (
    <SafeAreaView
      className="flex-1 bg-background"
      edges={['top', 'left', 'right']}
    >
      {scroll ? (
        <ScrollView contentContainerClassName="flex-grow">{body}</ScrollView>
      ) : (
        body
      )}
    </SafeAreaView>
  )
}
