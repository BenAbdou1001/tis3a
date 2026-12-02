import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
}

// What every async list shows when it has nothing to show.
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <View
      accessibilityRole="summary"
      className="items-center gap-2 rounded-lg border border-dashed border-border px-6 py-8"
    >
      <Text className="font-bold text-lg text-foreground">{title}</Text>
      {description ? (
        <Text className="text-center text-muted-foreground">{description}</Text>
      ) : null}
      {action}
    </View>
  )
}
