import type { ReactNode } from 'react'
import type { BlockType } from '@tis3a/contracts'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Segmented } from '@/shared/components/common/Segmented'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { cn } from '@/shared/lib/utils'
import { errorMessage, t } from '@/shared/i18n/t'
import { localDateIn } from '@/shared/lib/date'
import { toBlockRows, withBlockType } from '../api/mappers'
import { useSaveBlocks } from '../api/mutations'
import { useBlockSettings, useTodayDay } from '../api/queries'
import type { SettingsView } from '../types'
import { SettingsRow } from './SettingsRow'

interface YourDayRowProps {
  settings: SettingsView
  /** The habits list (W4.1) fills this; the row shows nothing there until it does. */
  habits?: ReactNode
}

const TYPE_OPTIONS = () =>
  [
    { value: 'focus', label: t('settings.day.focus') },
    { value: 'rest', label: t('settings.day.rest') },
  ] as const

/** The ten blocks of today, each kept for Focus or Rest; a change saves at once. */
export function YourDayRow({ settings, habits }: YourDayRowProps) {
  const day = useTodayDay(
    settings.timezone ? localDateIn(settings.timezone) : null,
  )
  const blocks = useBlockSettings()
  const save = useSaveBlocks()
  const error = day.error ?? blocks.error

  return (
    <SettingsRow
      id="day"
      title={t('settings.day.title')}
      description={t('settings.day.intro')}
    >
      {habits ? (
        <div className="flex flex-col gap-2 px-5 py-4">
          <h3 className="text-sm font-medium">{t('settings.day.habits')}</h3>
          {habits}
        </div>
      ) : null}
      <div className="flex flex-col gap-2 px-5 pt-4 pb-2">
        <h3 className="text-sm font-medium">{t('settings.day.blocks')}</h3>
        {error ? (
          <div role="alert" className="flex flex-col items-start gap-2 pb-2">
            <p className="text-sm text-destructive">
              {t('settings.day.failed')} {errorMessage(error)}
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => {
                void day.refetch()
                void blocks.refetch()
              }}
            >
              {t('common.retry')}
            </Button>
          </div>
        ) : day.data && blocks.data ? (
          day.data.blocks.length === 0 ? (
            <EmptyState title={t('settings.day.empty')} />
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {toBlockRows(day.data, blocks.data).map((row) => {
                const name = t(`blocks.${row.block}`)
                return (
                  <li
                    key={row.block}
                    className="flex min-h-14 items-center justify-between gap-3 py-1 not-last:border-b"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span
                        className={cn(
                          'text-sm',
                          row.exists
                            ? 'text-foreground'
                            : 'text-muted-foreground',
                        )}
                      >
                        {name}
                      </span>
                      {row.exists ? (
                        <span className="font-num text-xs text-muted-foreground">
                          {row.start}–{row.end}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {t('settings.day.absent')}
                        </span>
                      )}
                    </span>
                    <Segmented<BlockType>
                      className={cn(
                        'w-40 shrink-0',
                        !row.exists && 'opacity-60',
                      )}
                      label={t('settings.day.blockLabel', { block: name })}
                      options={TYPE_OPTIONS()}
                      value={row.type}
                      onValueChange={(type) =>
                        save.mutate(
                          withBlockType(blocks.data, {
                            block: row.block,
                            type,
                          }),
                        )
                      }
                    />
                  </li>
                )
              })}
            </ul>
          )
        ) : (
          <div className="flex flex-col gap-2 pb-2">
            <output className="sr-only">{t('common.pending')}</output>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton
                key={index}
                aria-hidden="true"
                className="h-12 w-full"
              />
            ))}
          </div>
        )}
      </div>
    </SettingsRow>
  )
}
