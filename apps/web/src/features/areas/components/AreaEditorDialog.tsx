import { FormDialog } from '@/shared/components/common/FormDialog'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { useAreas } from '../api/queries'
import { AreaForm } from './AreaForm'

interface AreaEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The area to edit; without it the dialog creates one. */
  areaId?: string
  /** After the area is saved, before the dialog closes. */
  onSaved?: () => void
}

/** "مجال جديد" / "تعديل المجال". The plan form, Week and Settings open it through the barrel. */
export function AreaEditorDialog({
  open,
  onOpenChange,
  areaId,
  onSaved,
}: AreaEditorDialogProps) {
  return open ? (
    <AreaEditor
      areaId={areaId}
      onSaved={onSaved}
      onClose={() => onOpenChange(false)}
    />
  ) : null
}

interface AreaEditorProps {
  areaId?: string
  onSaved?: () => void
  onClose: () => void
}

function AreaEditor({ areaId, onSaved, onClose }: AreaEditorProps) {
  const areas = useAreas()
  const area = areas.data?.find((entry) => entry.id === areaId)
  const title = areaId
    ? t('areas.editor.editTitle')
    : t('areas.editor.createTitle')

  if (areas.isSuccess && (!areaId || area)) {
    return (
      <AreaForm
        key={areaId ?? 'new'}
        area={area}
        areas={areas.data}
        onSaved={onSaved}
        onClose={onClose}
      />
    )
  }
  return (
    <FormDialog
      description={t('areas.editor.description')}
      title={title}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {areas.isPending ? (
        <output
          className="flex flex-col gap-4"
          aria-busy="true"
          aria-label={t('common.pending')}
        >
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-3/4" />
          <Skeleton className="h-24 w-full" />
        </output>
      ) : (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">
            {areas.isError
              ? errorMessage(areas.error)
              : t('errors.areas.notFound')}
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void areas.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}
    </FormDialog>
  )
}
