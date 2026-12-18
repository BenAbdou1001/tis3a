import type { Swatch } from '@tis3a/contracts'
import { Trash2 } from 'lucide-react'
import { Dot } from '@/shared/components/common/Dot'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayMonth, duration, hm, weekdayName } from '@/shared/lib/date'
import { useDeleteSession } from '../api/mutations'
import type { Session } from '../types'

interface SessionDialogProps {
  session: Session
  /** The area's colour, when the caller knows it. */
  swatch?: Swatch
  onClose: () => void
}

/** A logged session: area, task and times, with Delete (the toast's Undo restores it). Mounted to open. */
export function SessionDialog({
  session,
  swatch,
  onClose,
}: SessionDialogProps) {
  const remove = useDeleteSession()
  const area = session.areaName ?? t('sessions.session.archivedArea')
  return (
    <FormDialog
      title={
        <>
          {swatch ? <Dot swatch={swatch} /> : null}
          <span>
            {area} ·{' '}
            <span className="font-num">
              {hm(session.start)}–{hm(session.end)}
            </span>
          </span>
        </>
      }
      description={t('sessions.session.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {remove.error ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(remove.error)}</AlertDescription>
        </Alert>
      ) : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">{t('sessions.log.day')}</dt>
        <dd>
          {weekdayName(session.date)} {dayMonth(session.date)}
        </dd>
        <dt className="text-muted-foreground">{t('sessions.session.area')}</dt>
        <dd>{area}</dd>
        <dt className="text-muted-foreground">{t('sessions.session.task')}</dt>
        <dd>{session.taskTitle ?? t('sessions.session.noTask')}</dd>
        <dt className="text-muted-foreground">{t('sessions.session.times')}</dt>
        <dd>
          {/* font-num on a span only: its LTR direction would push the whole cell to the far side. */}
          <span className="font-num">
            {hm(session.start)}–{hm(session.end)}
          </span>
        </dd>
        <dt className="text-muted-foreground">
          {t('sessions.session.length')}
        </dt>
        <dd>{duration(session.minutes)}</dd>
        <dt className="text-muted-foreground">{t('sessions.session.block')}</dt>
        <dd>{t(`blocks.${session.block}`)}</dd>
      </dl>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 text-destructive hover:text-destructive sm:me-auto"
          disabled={remove.isPending}
          onClick={() =>
            // mutateAsync, not mutate's onSuccess: the refetch can unmount this dialog first, which drops that callback.
            void remove
              .mutateAsync(session)
              .then(onClose)
              .catch(() => undefined)
          }
        >
          <Trash2 aria-hidden="true" />
          {t('sessions.session.delete')}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={onClose}
        >
          {t('sessions.session.close')}
        </Button>
      </div>
    </FormDialog>
  )
}
