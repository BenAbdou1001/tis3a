import type { Block, BlockType } from '@tis3a/contracts'
import { Segmented } from '@/shared/components/common/Segmented'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { withBlockType } from '../api/mappers'
import { useSaveBlocks } from '../api/mutations'
import { useBlockSettings } from '../api/queries'

/** One block's Focus/Rest choice, the same setting as Settings → يومك (applies from today). Today's block dialog shows it. */
export function BlockTypeToggle({ block }: { block: Block }) {
  const blocks = useBlockSettings()
  const save = useSaveBlocks()
  const name = t(`blocks.${block}`)

  if (blocks.error) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-sm">{errorMessage(blocks.error)}</p>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => void blocks.refetch()}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  if (!blocks.data) {
    return (
      <output aria-busy="true" aria-label={t('common.pending')}>
        <Skeleton className="h-11 w-44" />
      </output>
    )
  }
  const settings = blocks.data
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Segmented<BlockType>
        className="w-44"
        label={t('settings.day.blockLabel', { block: name })}
        options={[
          { value: 'focus', label: t('settings.day.focus') },
          { value: 'rest', label: t('settings.day.rest') },
        ]}
        value={settings.find((entry) => entry.block === block)?.type ?? 'focus'}
        onValueChange={(type) =>
          save.mutate(withBlockType(settings, { block, type }))
        }
      />
      <span className="text-xs text-muted-foreground">
        {t('settings.day.alsoInSettings')}
      </span>
    </div>
  )
}
