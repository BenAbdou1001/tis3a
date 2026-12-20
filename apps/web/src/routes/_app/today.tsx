import { createFileRoute } from '@tanstack/react-router'
import { useAccount } from '@/features/auth'
import { EveningReview } from '@/features/close'
import { HabitCheck, HabitDoneButton, HabitsCard } from '@/features/habits'
import {
  FinishQuestion,
  LogWorkDialog,
  TodaySessionDialog,
} from '@/features/sessions'
import { BlockTypeToggle } from '@/features/settings'
import { TaskEditorDialog } from '@/features/tasks'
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
      name={useAccount()?.name}
      logWork={(block, onClose) => (
        <LogWorkDialog block={block} onClose={onClose} />
      )}
      session={(id, onClose) => (
        <TodaySessionDialog id={id} onClose={onClose} />
      )}
      blockType={(block) => <BlockTypeToggle block={block} />}
      finishQuestion={<FinishQuestion />}
      editTask={(task, onClose) => (
        <TaskEditorDialog open task={task} onOpenChange={onClose} />
      )}
      habits={(habits) => <HabitsCard habits={habits} />}
      habitCheck={(habit) => <HabitCheck habit={habit} />}
      habitDone={(habit) => <HabitDoneButton habit={habit} />}
      evening={(day) => (
        <EveningReview
          day={day}
          habitCheck={(habit) => <HabitCheck habit={habit} />}
        />
      )}
    />
  )
}
