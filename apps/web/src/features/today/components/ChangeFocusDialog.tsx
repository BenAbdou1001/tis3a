import { Dot } from '@/shared/components/common/Dot'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Button } from '@/shared/components/ui/button'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { t } from '@/shared/i18n/t'
import type { TodayArea, TodayTask } from '../types'

export interface FocusChoice {
  areaId: string
  taskId?: string
}

interface ChangeFocusDialogProps {
  areas: TodayArea[]
  tasks: TodayTask[]
  value: FocusChoice | null
  onChange: (choice: FocusChoice) => void
  onClose: () => void
}

const chip = 'min-h-11 rounded-full px-4'
const label = 'text-sm font-medium'

/** "اعمل على شيء آخر": another area or task for the next session only; the plan stays. Mounted to open. */
export function ChangeFocusDialog({
  areas,
  tasks,
  value,
  onChange,
  onClose,
}: ChangeFocusDialogProps) {
  const open = tasks.filter(
    (task) => task.areaId === value?.areaId && !task.done,
  )
  return (
    <FormDialog
      title={t('today.focus.changeDialog.title')}
      description={t('today.focus.changeDialog.description')}
      onOpenChange={(isOpen) => (isOpen ? undefined : onClose())}
    >
      <p aria-hidden="true" className="text-sm text-muted-foreground">
        {t('today.focus.changeDialog.description')}
      </p>
      <p id="change-focus-area" className={label}>
        {t('today.focus.changeDialog.area')}
      </p>
      <ToggleGroup
        type="single"
        dir="rtl"
        variant="outline"
        spacing={2}
        aria-labelledby="change-focus-area"
        value={value?.areaId ?? ''}
        onValueChange={(areaId) => (areaId ? onChange({ areaId }) : undefined)}
        className="flex-wrap justify-start"
      >
        {areas.map((area) => (
          <ToggleGroupItem key={area.id} value={area.id} className={chip}>
            <Dot swatch={area.swatch} />
            {area.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {value ? (
        open.length > 0 ? (
          <>
            <p id="change-focus-task" className={label}>
              {t('today.focus.changeDialog.task')}
            </p>
            <ToggleGroup
              type="single"
              dir="rtl"
              variant="outline"
              spacing={2}
              aria-labelledby="change-focus-task"
              value={value.taskId ?? ''}
              // Pressing the picked task again clears it: the task is optional.
              onValueChange={(taskId) =>
                onChange({ areaId: value.areaId, taskId: taskId || undefined })
              }
              className="flex-wrap justify-start"
            >
              {open.map((task) => (
                <ToggleGroupItem key={task.id} value={task.id} className={chip}>
                  {task.title}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('today.focus.changeDialog.noTasks')}
          </p>
        )
      ) : null}
      <Button className="min-h-11 self-end" onClick={onClose}>
        {t('today.focus.changeDialog.done')}
      </Button>
    </FormDialog>
  )
}
