import { useState } from 'react'
import { Archive } from 'lucide-react'
import type { AreaHasOpenTasksMetadata } from '@tis3a/contracts'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { ApiError } from '@/shared/types'
import { useArchiveArea } from '../api/mutations'
import type { Area } from '../types'

/** The open tasks a 409 `areas.hasOpenTasks` names; empty for any other failure. */
const openTasks = (error: unknown): AreaHasOpenTasksMetadata['tasks'] =>
  error instanceof ApiError && error.statusCodeKey === 'hasOpenTasks'
    ? ((error.metadata as Partial<AreaHasOpenTasksMetadata> | undefined)
        ?.tasks ?? [])
    : []

/** "أرشفة المجال" in the editor: a confirmation, then the area leaves the lists. Archiving deletes nothing. */
export function ArchiveAreaButton({
  area,
  onArchived,
}: {
  area: Area
  onArchived: () => void
}) {
  const [open, setOpen] = useState(false)
  const archive = useArchiveArea(area.id, () => {
    toast(t('areas.editor.archived', { area: area.name }))
    setOpen(false)
    onArchived()
  })
  const tasks = openTasks(archive.error)

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="min-h-11 sm:me-auto"
        onClick={() => {
          archive.reset()
          setOpen(true)
        }}
      >
        <Archive aria-hidden="true" />
        {t('areas.editor.archive')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        tone="neutral"
        title={t('areas.editor.archiveTitle', { area: area.name })}
        description={t('areas.editor.archiveDescription')}
        confirmLabel={t('areas.editor.archiveConfirm')}
        isPending={archive.isPending}
        error={archive.isError ? errorMessage(archive.error) : undefined}
        onConfirm={() => archive.mutate()}
      >
        {tasks.length > 0 ? (
          <ul
            aria-label={t('areas.editor.openTasks')}
            className="list-disc ps-5 text-sm"
          >
            {tasks.map((task) => (
              <li key={task.id}>{task.title}</li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>
    </>
  )
}
