import { BrandMark } from '@/shared/components/common/BrandMark'
import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'

// What the `_app` layout shows while the session is checked: the shape of the shell and of a page, no layout shift.
export function AppPending() {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex min-h-dvh w-full max-w-[1248px] flex-col gap-6 px-4 pt-3 sm:px-6 sm:pt-4"
    >
      <div className="flex min-h-14 items-center justify-between">
        <BrandMark className="size-10" />
        <Skeleton className="h-11 w-40 rounded-full sm:w-72" />
        <Skeleton className="size-11 rounded-full" />
      </div>
      <CardSkeleton rows={4} />
      <CardSkeleton rows={2} />
    </div>
  )
}
