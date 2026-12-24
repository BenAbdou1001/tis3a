import { ListPlus } from 'lucide-react'
import { useRef } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayMonth } from '@/shared/lib/date'
import { useFinishNote } from '../api/mutations'
import { useNotesList } from '../api/queries'
import { writtenOn } from '../lib/written'
import type { Note, NoteArea } from '../types'
import { NoteForm } from './NoteForm'
import { NoteToTask } from './NoteToTask'

interface NotesCardProps {
  areas: NoteArea[]
  /** The area being worked on: the card shows and writes its notes. `null`: the notes of every area. */
  areaId: string | null
}

/** "ملاحظات": what not to forget. A note stays, whatever the day, until it is ticked off or becomes a task. */
export function NotesCard({ areas, areaId }: NotesCardProps) {
  const notes = useNotesList()
  const rows = useRef<HTMLUListElement>(null)
  const active = areas.find((area) => area.id === areaId)
  const list = (notes.data ?? []).filter(
    (note) => areaId === null || note.areaId === areaId,
  )

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-baseline gap-3">
        <h2 className="min-w-0 truncate text-base font-medium">
          {active
            ? t('notes.titleOf', { area: active.name })
            : t('notes.title')}
        </h2>
        {list.length > 0 ? (
          <span className="text-xs text-muted-foreground">{list.length}</span>
        ) : null}
      </div>
      <NoteForm
        areas={areas}
        areaId={areaId}
        onAdded={() => {
          // The new note is the first row: a scrolled list would hide it.
          if (rows.current) {
            rows.current.scrollTop = 0
          }
        }}
      />
      {notes.error && !notes.data ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm">
            {t('notes.failed')} {errorMessage(notes.error)}
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void notes.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : !notes.data ? (
        <output
          aria-busy="true"
          aria-label={t('common.pending')}
          className="flex flex-col gap-2"
        >
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </output>
      ) : list.length === 0 ? (
        <p className="flex min-h-14 items-center text-sm text-balance text-muted-foreground">
          {t(active ? 'notes.emptyArea' : 'notes.empty')}
        </p>
      ) : (
        // Half a row shows at the cut: the list goes on, and the card keeps its size however long it gets.
        <ul
          ref={rows}
          className="m-0 flex max-h-49 list-none flex-col divide-y overflow-y-auto overscroll-contain p-0"
        >
          {list.map((note) => (
            <NoteRow
              key={note.id}
              note={note}
              areas={areas}
              showArea={areaId === null}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function NoteRow({
  note,
  areas,
  showArea,
}: {
  note: Note
  areas: NoteArea[]
  showArea: boolean
}) {
  const finish = useFinishNote()
  const area = areas.find((entry) => entry.id === note.areaId)
  return (
    <li className="flex min-h-14 shrink-0 items-center gap-1 py-1">
      <span className="flex size-11 shrink-0 items-center justify-center">
        <Checkbox
          className="relative size-5 rounded-full after:absolute after:-inset-3 after:content-['']"
          checked={false}
          disabled={finish.isPending}
          onCheckedChange={() => finish.mutate(note.id)}
          aria-label={t('notes.finish', { note: note.text })}
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm break-words">{note.text}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {showArea && area ? (
            <>
              <Dot swatch={area.swatch} className="size-2" />
              {area.name}
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          {dayMonth(writtenOn(note))}
        </span>
      </span>
      <NoteToTask
        note={note}
        areas={areas}
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 text-muted-foreground"
        aria-label={t('notes.toTask', { note: note.text })}
        title={t('notes.toTaskShort')}
      >
        <ListPlus aria-hidden="true" />
      </NoteToTask>
    </li>
  )
}
