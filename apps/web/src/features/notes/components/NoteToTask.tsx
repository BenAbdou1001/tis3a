import type { ComponentProps } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { t } from '@/shared/i18n/t'
import { useNoteToTask } from '../api/mutations'
import type { Note, NoteArea } from '../types'

interface NoteToTaskProps extends ComponentProps<typeof Button> {
  note: Note
  areas: NoteArea[]
}

/** The button that turns a note into a task of this week; for a general one it first asks in which area. */
export function NoteToTask({ note, areas, ...button }: NoteToTaskProps) {
  const toTask = useNoteToTask()
  if (areas.some(({ id }) => id === note.areaId)) {
    return (
      <Button
        {...button}
        disabled={toTask.isPending}
        onClick={() => toTask.mutate({ note })}
      />
    )
  }
  return areas.length > 0 ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button {...button} disabled={toTask.isPending} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t('notes.taskIn')}</DropdownMenuLabel>
        {areas.map((area) => (
          <DropdownMenuItem
            key={area.id}
            className="min-h-11"
            onSelect={() => toTask.mutate({ note, areaId: area.id })}
          >
            <Dot swatch={area.swatch} />
            {area.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null
}
