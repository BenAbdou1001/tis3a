import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AreaEditorDialog } from '@/features/areas'
import { HabitChains, habitsListOptions } from '@/features/habits'
import { NoteSlips, notesListOptions } from '@/features/notes'
import { RebalancePanel } from '@/features/plans'
import {
  LogWorkDialog,
  SessionDialog,
  prefetchTimer,
  timerOptions,
} from '@/features/sessions'
import { TaskEditorDialog } from '@/features/tasks'
import { DayPeriodPanel, StartFocus } from '@/features/today'
import { WeekPage, WeekSkeleton, prefetchWeek } from '@/features/week'
import { loadPage } from '@/shared/lib/load-page'
import { pageHead } from '@/shared/lib/head'

// A bad `?week=` falls back to this week instead of erroring. `?rebalance=true` opens on the rebalance.
const weekSearch = z.object({
  week: z.iso.date().optional().catch(undefined),
  rebalance: z.boolean().optional().catch(undefined),
})

export const Route = createFileRoute('/_app/week')({
  head: pageHead('shell.nav.week'),
  validateSearch: weekSearch,
  loaderDeps: ({ search }) => ({ week: search.week }),
  // Every query of the page: its skeleton stays until all of it can show.
  loader: ({ context: { queryClient }, deps }) =>
    loadPage(
      prefetchWeek(queryClient, deps.week),
      prefetchTimer(queryClient),
      queryClient.ensureQueryData(notesListOptions()),
      queryClient.ensureQueryData(habitsListOptions()),
    ),
  pendingComponent: WeekSkeleton,
  component: WeekRoute,
})

function WeekRoute() {
  const { week, rebalance } = Route.useSearch()
  const timer = useQuery(timerOptions()).data
  return (
    <WeekPage
      // A new week remounts the page: the open tab and an open list do not carry over.
      key={week ?? 'current'}
      week={week}
      opensRebalance={rebalance}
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
