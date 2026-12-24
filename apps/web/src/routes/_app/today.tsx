import { createFileRoute } from '@tanstack/react-router'
import { EveningReview } from '@/features/close'
import { HabitCheck, HabitsCard } from '@/features/habits'
import { NotesCard } from '@/features/notes'
import {
  FinishQuestion,
  LogWorkDialog,
  TodaySessionDialog,
} from '@/features/sessions'
import { TodayPage, todayQueryOptions } from '@/features/today'

export const Route = createFileRoute('/_app/today')({
  // prefetch, not ensure: a failed load shows the page's own error with a retry.
  loader: ({ context }) =>
    context.queryClient.prefetchQuery(todayQueryOptions()),
  component: TodayRoute,
})

function TodayRoute() {
  return (
    <TodayPage
      logWork={(block, onClose) => (
        <LogWorkDialog block={block} onClose={onClose} />
      )}
      session={(id, onClose) => (
        <TodaySessionDialog id={id} onClose={onClose} />
      )}
      finishQuestion={<FinishQuestion />}
      notes={(areas, areaId) => <NotesCard areas={areas} areaId={areaId} />}
      habits={(habits) => <HabitsCard habits={habits} />}
      evening={(day) => (
        <EveningReview
          day={day}
          habitCheck={(habit) => <HabitCheck habit={habit} />}
        />
      )}
    />
  )
}
