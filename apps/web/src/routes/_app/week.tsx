import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AreaEditorDialog } from '@/features/areas'
import { RebalanceSheet } from '@/features/plans'
import { LogWorkDialog, SessionDialog } from '@/features/sessions'
import { TaskEditorDialog } from '@/features/tasks'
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
  return (
    <WeekPage
      // A new week remounts the page: folds and an open sheet do not carry over.
      key={week ?? 'current'}
      week={week}
      rebalance={(input, onClose) => (
        <RebalanceSheet {...input} onClose={onClose} />
      )}
      editArea={(areaId, onClose) => (
        <AreaEditorDialog open areaId={areaId} onOpenChange={onClose} />
      )}
      editTask={(task, onClose) => (
        <TaskEditorDialog open task={task} onOpenChange={onClose} />
      )}
      addTask={(areaId, onClose) => (
        <TaskEditorDialog open areaId={areaId} onOpenChange={onClose} />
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
    />
  )
}
