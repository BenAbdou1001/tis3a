import { ListPlus, Plus, Tag } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { Input } from '@/shared/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayMonth, localDateIn } from '@/shared/lib/date'
import { useCreateNote, useFinishNote, useNoteToTask } from '../api/mutations'
import { useNotesList } from '../api/queries'
import type { Note, NoteArea } from '../types'

/** Longest note (domain rule): one line, and it becomes a task title unchanged. */
const TEXT_MAX = 200
/** The general choice of the area select (Radix takes no empty value). */
const GENERAL = 'general'

/** The day it was written, where the reader is. */
const writtenOn = (note: Note) =>
  dayMonth(
    localDateIn(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      new Date(note.createdAt),
    ),
  )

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

function NoteForm({
  areas,
  areaId,
  onAdded,
}: NotesCardProps & { onAdded: () => void }) {
  const [text, setText] = useState('')
  const [picked, setPicked] = useState(GENERAL)
  const create = useCreateNote()
  const inputId = useId()
  // While working, the note goes to the area at hand without asking.
  const target = areaId ?? (picked === GENERAL ? undefined : picked)
  const chosen = areas.find((area) => area.id === picked)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const line = text.trim()
    if (!line || create.isPending) {
      return
    }
    // The line stays in the field until it is saved: a failed save loses nothing.
    create.mutate(
      { text: line, areaId: target },
      {
        onSuccess: () => {
          setText('')
          onAdded()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <label htmlFor={inputId} className="sr-only">
        {t('notes.write')}
      </label>
      <Input
        id={inputId}
        value={text}
        maxLength={TEXT_MAX}
        autoComplete="off"
        placeholder={t('notes.placeholder')}
        onChange={(event) => setText(event.target.value)}
        className="h-11 min-w-0 flex-1"
      />
      {/* Always there, never a row that appears while typing: the card must not change height under the hands. */}
      {areaId === null && areas.length > 0 ? (
        <Select value={picked} onValueChange={setPicked}>
          <SelectTrigger
            aria-label={t('notes.area')}
            className="w-16 shrink-0 px-3 data-[size=default]:h-11"
          >
            <SelectValue>
              {chosen ? (
                <Dot swatch={chosen.swatch} className="size-3" />
              ) : (
                <Tag aria-hidden="true" className="text-muted-foreground" />
              )}
              <span className="sr-only">
                {chosen?.name ?? t('notes.general')}
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent position="popper" sideOffset={4} align="end">
            <SelectItem value={GENERAL} className="min-h-11">
              {t('notes.general')}
            </SelectItem>
            {areas.map((area) => (
              <SelectItem key={area.id} value={area.id} className="min-h-11">
                <Dot swatch={area.swatch} />
                {area.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <Button
        type="submit"
        variant="outline"
        size="icon"
        className="size-11 shrink-0"
        aria-label={t('notes.add')}
        disabled={!text.trim() || create.isPending}
      >
        <Plus aria-hidden="true" />
      </Button>
    </form>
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
  const toTask = useNoteToTask()
  const area = areas.find((entry) => entry.id === note.areaId)
  const trigger = (onClick?: () => void) => (
    <Button
      variant="ghost"
      size="icon"
      className="size-11 shrink-0 text-muted-foreground"
      aria-label={t('notes.toTask', { note: note.text })}
      title={t('notes.toTaskShort')}
      disabled={toTask.isPending}
      onClick={onClick}
    >
      <ListPlus aria-hidden="true" />
    </Button>
  )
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
          {writtenOn(note)}
        </span>
      </span>
      {area ? (
        trigger(() => toTask.mutate({ note }))
      ) : areas.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>{trigger()}</DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t('notes.taskIn')}</DropdownMenuLabel>
            {areas.map((entry) => (
              <DropdownMenuItem
                key={entry.id}
                className="min-h-11"
                onSelect={() => toTask.mutate({ note, areaId: entry.id })}
              >
                <Dot swatch={entry.swatch} />
                {entry.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </li>
  )
}
