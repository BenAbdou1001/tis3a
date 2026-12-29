import { useId } from 'react'
import type { ReactNode } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { HoldButton } from './HoldButton'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Names what will be lost, so the user knows what they confirm. */
  description: string
  confirmLabel: string
  /** `destructive` (red) only when the action deletes something; anything else is `neutral` (ui-brand §6). */
  tone?: 'destructive' | 'neutral'
  onConfirm: () => void
  /** While true the action button waits; the caller closes the dialog once the action succeeded. */
  isPending?: boolean
  /** Why the last attempt failed; the dialog stays open so the user can retry or cancel. */
  error?: string
  /** Extra content under the description, such as a phrase to type. */
  children?: ReactNode
  /** Keeps the action button disabled, e.g. until the phrase matches. */
  confirmDisabled?: boolean
  /** The action runs only after its button is held: for what cannot be brought back and asks nothing else. */
  hold?: boolean
}

// The confirmation every destructive action goes through.
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  tone = 'destructive',
  onConfirm,
  isPending = false,
  error,
  children,
  confirmDisabled = false,
  hold = false,
}: ConfirmDialogProps) {
  const holdId = useId()
  const action = {
    variant: tone === 'destructive' ? 'destructive' : 'default',
    disabled: isPending || confirmDisabled,
    className: 'min-h-11',
    children: isPending ? t('common.pending') : confirmLabel,
  } as const
  return (
    // No closing while the action runs: the caller's success handling (toast, focus) would be lost.
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {error && (
          <Alert variant="destructive">
            <AlertTitle>{t('common.failed')}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {hold ? (
          <p id={holdId} className="text-sm text-muted-foreground">
            {t('common.hold')}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} className="min-h-11">
            {t('common.cancel')}
          </AlertDialogCancel>
          {hold ? (
            <HoldButton
              {...action}
              aria-describedby={holdId}
              onHold={onConfirm}
            />
          ) : (
            <Button {...action} onClick={onConfirm} />
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
