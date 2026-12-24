import { EmptyState } from '@/shared/components/common/EmptyState'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { useLogWorkData } from '../api/queries'
import type { LogBlock } from '../types'
import { LogForm } from './LogForm'

interface LogWorkDialogProps {
  onClose: () => void
  /** Opened from a block of today: the form starts at its first free minute, in its planned area. */
  block?: LogBlock
  /** Opened from a day of the Week calendar: the form starts on that day (`YYYY-MM-DD`, today or earlier this week). */
  date?: string
}

/** "تسجيل عمل": mounted to open. Shows the form once the week, areas, tasks and sessions have loaded. */
export function LogWorkDialog({ onClose, block, date }: LogWorkDialogProps) {
  const { data, error, retry } = useLogWorkData()

  if (data && data.areas.length > 0) {
    return <LogForm data={data} block={block} date={date} onClose={onClose} />
  }
  return (
    <FormDialog
      title={t('sessions.log.title')}
      description={t('sessions.log.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {error ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{errorMessage(error)}</p>
          <Button variant="outline" className="min-h-11" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      ) : data ? (
        <EmptyState
          title={t('sessions.log.noAreasTitle')}
          description={t('sessions.log.noAreasDescription')}
        />
      ) : (
        <output
          className="flex flex-col gap-4"
          aria-busy="true"
          aria-label={t('common.pending')}
        >
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-11 w-full" />
        </output>
      )}
      {/* No corner X on the dialog: these states need their own way out. */}
      <Button variant="outline" className="min-h-11 self-end" onClick={onClose}>
        {t('sessions.session.close')}
      </Button>
    </FormDialog>
  )
}
