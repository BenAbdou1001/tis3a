import type { ErrorComponentProps } from '@tanstack/react-router'
import { Button } from '@/shared/components/ui/button'
import { EmptyState } from './EmptyState'

/** Route-level error screen (TanStack Router `errorComponent`). */
export function ErrorBoundary({ reset }: ErrorComponentProps) {
  return (
    <EmptyState
      title="حدث خطأ غير متوقع"
      description="حاول مرة أخرى بعد لحظات."
      action={<Button onClick={reset}>إعادة المحاولة</Button>}
    />
  )
}
