import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AreaEditorDialog } from '@/features/areas'
import { HabitChains } from '@/features/habits'
import { NoteSlips } from '@/features/notes'
import { RebalancePanel } from '@/features/plans'
import { LogWorkDialog, SessionDialog, timerOptions } from '@/features/sessions'
import { TaskEditorDialog } from '@/features/tasks'
import { DayPeriodPanel, StartFocus } from '@/features/today'
import { WeekPage, prefetchWeek } from '@/features/week'

// A bad `?week=` falls back to this week instead of erroring.
const weekSearch = z.object({ week: z.iso.date().optional().catch(undefined) })

export const Route = createFileRoute('/_app/week')({
  validateSearch: weekSearch,
  loaderDeps: ({ search }) => ({ week: search.week }),
  // prefetch, not ensure: a failed load shows the page's own error with a retry.
  loader: ({ context, deps }) => prefetchWeek(context.queryClient, deps.week),
  component: WeekRoute,
})

function WeekRoute() {
  const { week } = Route.useSearch()
  const timer = useQuery(timerOptions()).data
  return (
    <WeekPage
      // A new week remounts the page: the open tab and an open list do not carry over.
      key={week ?? 'current'}
      week={week}
      rebalance={(input, actions) => <RebalancePanel {...input} {...actions} />}
      editArea={(areaId, { onClose, onSaved }) => (
        <AreaEditorDialog
          open
          areaId={areaId}
          onSaved={onSaved}
          onOpenChange={onClose}
        />
      )}
      editTask={(task, onClose) => (
        <TaskEditorDialog open task={task} onOpenChange={onClose} />
      )}
      addGoalTask={(onClose) => (
        <TaskEditorDialog open isGoal onOpenChange={onClose} />
      )}
      logWork={(date, onClose) => (
        <LogWorkDialog date={date} onClose={onClose} />
      )}
      session={(session, onClose) => (
        <SessionDialog
          session={session}
          swatch={session.swatch}
          onClose={onClose}
        />
      )}
      start={(input) => (
        <StartFocus {...input} runningAreaId={timer?.areaId ?? null} />
      )}
      notes={(input) => <NoteSlips {...input} />}
      period={(input) => <DayPeriodPanel {...input} />}
      habits={(today) => <HabitChains today={today} />}
    />
  )
}
