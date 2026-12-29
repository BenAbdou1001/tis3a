import { createFileRoute } from '@tanstack/react-router'
import {
  EveningReview,
  MorningSky,
  prefetchClosePreview,
} from '@/features/close'
import { HabitCheck, HabitsCard } from '@/features/habits'
import { NotesCard, notesListOptions } from '@/features/notes'
import {
  FinishQuestion,
  LogWorkDialog,
  TodaySessionDialog,
  prefetchTimer,
} from '@/features/sessions'
import { TodayPage, TodaySkeleton, prefetchToday } from '@/features/today'
import { WeekShareDialog } from '@/features/wrapup'
import { loadPage } from '@/shared/lib/load-page'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import { pageHead } from '@/shared/lib/head'

export const Route = createFileRoute('/_app/today')({
  head: pageHead('shell.nav.today'),
  // Every query of the page: its skeleton stays until all of it can show.
  loader: ({ context: { queryClient } }) =>
    loadPage(
      prefetchToday(queryClient),
      prefetchClosePreview(queryClient),
      prefetchTimer(queryClient),
      queryClient.ensureQueryData(notesListOptions()),
    ),
  pendingComponent: TodaySkeleton,
  component: TodayRoute,
})

function TodayRoute() {
  return (
    <TodayPage
      // A replay of the guides starts the page over.
      key={useFirstWeekStore((state) => state.replays)}
      logWork={(block, onClose) => (
        <LogWorkDialog block={block} onClose={onClose} />
      )}
      session={(id, onClose) => (
        <TodaySessionDialog id={id} onClose={onClose} />
      )}
      finishQuestion={<FinishQuestion />}
      notes={(areas, areaId) => <NotesCard areas={areas} areaId={areaId} />}
      habits={(habits) => <HabitsCard habits={habits} />}
      evening={(day, guide) => (
        <EveningReview
          day={day}
          guide={guide}
          habitCheck={(habit, date) => <HabitCheck habit={habit} date={date} />}
        />
      )}
      morning={(day, onEnd) => (
        <MorningSky
          day={day}
          habitCheck={(habit, date) => <HabitCheck habit={habit} date={date} />}
          onEnd={onEnd}
        />
      )}
      weekShare={(weekStart, onClose) => (
        <WeekShareDialog weekStart={weekStart} onClose={onClose} />
      )}
    />
  )
}
