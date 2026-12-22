import { useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { ApiError } from '@/shared/types'
import { useSaveAvatar } from '../api/mutations'

/** Picks a new profile picture, or removes the one there is. */
export function AvatarControls({ hasPicture }: { hasPicture: boolean }) {
  const save = useSaveAvatar()
  const inputRef = useRef<HTMLInputElement>(null)
  const [removing, setRemoving] = useState(false)
  // Anything but an API error: the browser could not read the file as a picture.
  const failure = save.error
    ? save.error instanceof ApiError
      ? errorMessage(save.error)
      : t('errors.users.avatarInvalid')
    : null

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          // Named formats, not image/*: an iPhone then hands over a JPEG instead of a HEIC no other browser opens.
          accept="image/jpeg,image/png,image/webp"
          hidden
          aria-label={t('settings.account.photo')}
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Picking the same file again must fire a change.
            event.target.value = ''
            if (file) {
              save.mutate(file)
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={save.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {save.isPending
            ? t('common.pending')
            : hasPicture
              ? t('settings.account.photoChange')
              : t('settings.account.photoAdd')}
        </Button>
        {hasPicture ? (
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            disabled={save.isPending}
            onClick={() => {
              save.reset()
              setRemoving(true)
            }}
          >
            {t('settings.account.photoRemove')}
          </Button>
        ) : null}
      </div>
      {failure && !removing ? (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      ) : null}
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('settings.account.photoRemoveTitle')}
        description={t('settings.account.photoRemoveDescription')}
        confirmLabel={t('settings.account.photoRemove')}
        isPending={save.isPending}
        error={failure ?? undefined}
        onConfirm={() =>
          save.mutate(null, { onSuccess: () => setRemoving(false) })
        }
      />
    </div>
  )
}
