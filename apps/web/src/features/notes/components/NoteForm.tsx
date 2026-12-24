import { Plus, Tag } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { t } from '@/shared/i18n/t'
import { useCreateNote } from '../api/mutations'
import type { NoteArea } from '../types'

/** Longest note (domain rule): one line, and it becomes a task title unchanged. */
const TEXT_MAX = 200
/** The general choice of the area select (Radix takes no empty value). */
const GENERAL = 'general'

interface NoteFormProps {
  /** Offered while no area is at hand; empty: the note is a general one. */
  areas: NoteArea[]
  areaId: string | null
  onAdded?: () => void
}

/** Writes a note: of the area at hand, or of the one picked. */
export function NoteForm({ areas, areaId, onAdded }: NoteFormProps) {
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
          onAdded?.()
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
