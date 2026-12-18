import { useId } from 'react'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { t } from '@/shared/i18n/t'
import type { LogTask } from '../types'

interface TaskSelectProps {
  areaName: string
  /** The area's open tasks. */
  tasks: readonly LogTask[]
  /** Empty for no task. */
  value: string
  onChange: (taskId: string) => void
}

// Radix Select items cannot hold an empty value: "no task" is this sentinel.
const NONE = 'none'
const GROUPS = [
  { thisWeek: true, label: 'sessions.log.thisWeek' },
  { thisWeek: false, label: 'sessions.log.notThisWeek' },
] as const

/** The optional task of a log, out of the area's open tasks. */
export function TaskSelect({
  areaName,
  tasks,
  value,
  onChange,
}: TaskSelectProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{t('sessions.log.task', { area: areaName })}</Label>
      <Select
        dir="rtl"
        value={value || NONE}
        onValueChange={(next) => onChange(next === NONE ? '' : next)}
      >
        <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>
            {tasks.length > 0
              ? t('sessions.log.noTask')
              : t('sessions.log.noOpenTasks', { area: areaName })}
          </SelectItem>
          {GROUPS.map(({ thisWeek, label }) => {
            const group = tasks.filter((task) => task.thisWeek === thisWeek)
            return group.length > 0 ? (
              <SelectGroup key={label}>
                <SelectLabel>{t(label)}</SelectLabel>
                {group.map((task) => (
                  <SelectItem key={task.id} value={task.id}>
                    {task.title}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : null
          })}
        </SelectContent>
      </Select>
    </div>
  )
}
