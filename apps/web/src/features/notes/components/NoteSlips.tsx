import { Check, ListPlus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { ListSheet } from '@/shared/components/common/ListSheet'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useListMotion } from '@/shared/hooks/use-list-motion'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayMonth } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useDeleteNote, useFinishNote } from '../api/mutations'
import { useNotesList, useWrittenOn } from '../api/queries'
import type { Note, NoteArea } from '../types'
import { NoteForm } from './NoteForm'
import { NoteToTask } from './NoteToTask'

/** Slips on the page itself; the list holds them all. */
const SHOWN = 3

interface NoteSlipsProps {
  areas: NoteArea[]
  /** The area in view: its notes. `null`: the notes that belong to no area. */
  areaId: string | null
}

/** The latest notes as slips of paper, so they never read as tasks; the whole list opens beside the page. */
export function NoteSlips({ areas, areaId }: NoteSlipsProps) {
  const notes = useNotesList()
  const [listing, setListing] = useState(false)
  const slips = useListMotion<HTMLUListElement>()
  const all = useListMotion<HTMLUListElement>()
  const area = areas.find(({ id }) => id === areaId)
  const list = (notes.data ?? []).filter((note) => note.areaId === areaId)
  const title = area
    ? t('notes.titleOf', { area: area.name })
    : t('notes.slips.general')

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h3 className="text-lg font-medium">{title}</h3>
        <div className="-mx-3 flex flex-wrap">
          <Button
            variant="ghost"
            className="min-h-11 text-primary"
            onClick={() => setListing(true)}
          >
            <Plus aria-hidden="true" />
            {t('notes.slips.add')}
          </Button>
          {list.length > 0 ? (
            <Button
              variant="ghost"
              className="min-h-11 text-primary"
              onClick={() => setListing(true)}
            >
              {t('notes.slips.all', { count: list.length })}
            </Button>
          ) : null}
        </div>
      </div>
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
          className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5"
        >
          <Skeleton className="h-24 rounded-sm md:h-37" />
          <Skeleton className="h-24 rounded-sm max-md:hidden md:h-37" />
          <Skeleton className="h-24 rounded-sm max-md:hidden md:h-37" />
        </output>
      ) : list.length === 0 ? (
        <p className="text-muted-foreground">
          {t(area ? 'notes.slips.emptyArea' : 'notes.slips.empty')}
        </p>
      ) : (
        <ul
          ref={slips}
          className="relative m-0 grid animate-in fade-in-0 list-none grid-cols-1 gap-4 p-0 md:grid-cols-3 md:gap-5"
        >
          {list.slice(0, SHOWN).map((note) => (
            <Slip key={note.id} note={note} onTint={area !== undefined} />
          ))}
        </ul>
      )}
      {listing ? (
        <ListSheet
          title={
            <>
              {area ? <Dot swatch={area.swatch} className="size-3" /> : null}
              <span className="min-w-0 truncate">{title}</span>
            </>
          }
          onClose={() => setListing(false)}
        >
          {/* The page says which notes these are: no area to pick. */}
          <NoteForm areas={[]} areaId={areaId} />
          <ul
            ref={all}
            className="relative m-0 flex list-none flex-col gap-4 p-0"
          >
            {list.length === 0 ? (
              <li className="text-muted-foreground">
                {t(area ? 'notes.slips.emptyArea' : 'notes.slips.empty')}
              </li>
            ) : null}
            {list.map((note) => (
              <Slip key={note.id} note={note} full>
                <Actions note={note} areas={areas} />
              </Slip>
            ))}
          </ul>
        </ListSheet>
      ) : null}
    </section>
  )
}

function Slip({
  note,
  full = false,
  onTint = false,
  children,
}: {
  note: Note
  /** The whole text; on the page a long one stops after three lines. */
  full?: boolean
  /** On the colour of an area the paper is white. */
  onTint?: boolean
  children?: ReactNode
}) {
  const written = useWrittenOn(note)
  return (
    <li
      className={cn(
        'relative flex flex-col justify-between gap-3 rounded-sm px-5 py-4',
        // The corner at the end of the last line is cut, and folded back.
        'ltr:[clip-path:polygon(0_0,100%_0,100%_calc(100%-20px),calc(100%-20px)_100%,0_100%)] rtl:[clip-path:polygon(0_0,100%_0,100%_100%,20px_100%,0_calc(100%-20px))]',
        onTint ? 'bg-card' : 'bg-background',
        !full && 'md:min-h-37',
      )}
    >
      <p
        className={cn(
          'leading-7 break-words',
          full ? 'pe-8' : 'line-clamp-3 max-md:line-clamp-2',
        )}
      >
        {note.text}
      </p>
      <div className="flex flex-wrap items-center gap-x-1 pe-4 max-md:pe-6">
        <span
          className={cn(
            'text-[13px] text-muted-foreground',
            full ? 'me-auto' : 'max-md:hidden',
          )}
        >
          {dayMonth(written)}
        </span>
        {children}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          'absolute end-0 bottom-0 size-5',
          onTint ? 'bg-foreground/25' : 'bg-foreground/15',
        )}
      />
    </li>
  )
}

function Actions({ note, areas }: { note: Note; areas: NoteArea[] }) {
  const finish = useFinishNote()
  const remove = useDeleteNote()
  return (
    <>
      <Button
        variant="ghost"
        className="min-h-11 px-3"
        aria-label={t('notes.finish', { note: note.text })}
        disabled={finish.isPending}
        onClick={() => finish.mutate(note.id)}
      >
        <Check aria-hidden="true" />
        {t('notes.slips.finish')}
      </Button>
      <NoteToTask
        note={note}
        areas={areas}
        variant="ghost"
        className="min-h-11 px-3"
        aria-label={t('notes.toTask', { note: note.text })}
      >
        <ListPlus aria-hidden="true" />
        {t('notes.slips.toTask')}
      </NoteToTask>
      {/* In the slip's top corner: a third button beside the others would wrap onto a line of its own. */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute end-1 top-1 size-11 text-muted-foreground"
        aria-label={t('notes.delete', { note: note.text })}
        title={t('notes.deleteShort')}
        disabled={remove.isPending}
        onClick={() => remove.mutate(note)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </>
  )
}
