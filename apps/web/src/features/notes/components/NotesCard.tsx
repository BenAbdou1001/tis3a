import { ListPlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { RowsSkeleton } from '@/shared/components/common/RowsSkeleton'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { useListMotion } from '@/shared/hooks/use-list-motion'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayMonth } from '@/shared/lib/date'
import { useDeleteNote, useFinishNote } from '../api/mutations'
import { useNotesList, useWrittenOn } from '../api/queries'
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
  const rows = useListMotion<HTMLUListElement>()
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
      <NoteForm areas={areas} areaId={areaId} />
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
          <RowsSkeleton rows={2} />
        </output>
      ) : (
        // Half a row shows at the cut: the list goes on, and the card keeps its size however long it gets.
        <ul
          ref={rows}
          className="relative m-0 flex max-h-49 animate-in fade-in-0 list-none flex-col divide-y overflow-y-auto overscroll-contain p-0"
        >
          {/* A row too, so the last note is seen leaving. */}
          {list.length === 0 ? (
            <li
              data-empty
              className="flex min-h-14 items-center text-sm text-balance text-muted-foreground"
            >
              {t(active ? 'notes.emptyArea' : 'notes.empty')}
            </li>
          ) : null}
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
  const written = useWrittenOn(note)
  const finish = useFinishNote()
  const remove = useDeleteNote()
  // The note goes at once: the tick shows on the row as it leaves.
  const [ticked, setTicked] = useState(false)
  const area = areas.find((entry) => entry.id === note.areaId)
  return (
    <li className="flex min-h-14 shrink-0 items-center gap-1 py-1">
      <span className="flex size-11 shrink-0 items-center justify-center">
        <Checkbox
          className="relative size-5 rounded-full disabled:opacity-100 after:absolute after:-inset-3 after:content-['']"
          checked={ticked}
          disabled={finish.isPending}
          onCheckedChange={() => {
            setTicked(true)
            finish.mutate(note.id)
          }}
          aria-label={t('notes.finish', { note: note.text })}
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm break-words">{note.text}</span>
        <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          {showArea && area ? (
            <>
              <Dot swatch={area.swatch} className="size-2" />
              {area.name}
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          {dayMonth(written)}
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
      <Button
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 text-muted-foreground"
        aria-label={t('notes.delete', { note: note.text })}
        title={t('notes.deleteShort')}
        disabled={remove.isPending}
        onClick={() => remove.mutate(note)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </li>
  )
}
