import type { ReactNode } from 'react'
import { PRAYERS } from '@tis3a/contracts'
import type { Block, Prayer } from '@tis3a/contracts'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { localDateIn } from '@/shared/lib/date'
import { toBlockRows, withBlockType } from '../api/mappers'
import { useSaveBlocks } from '../api/mutations'
import { useBlockSettings, useTodayDay } from '../api/queries'
import type { SettingsView } from '../types'
import { BlockToggle } from './BlockToggle'
import { SettingsRow } from './SettingsRow'

interface DayRowProps {
  settings: SettingsView
  /** The reminder of this prayer (W1.7), under its time. */
  reminderOf?: (prayer: Prayer) => ReactNode
}

/** The day as its five prayers: the block before each and the block after it. A block switches between Focus and Rest at once. */
export function DayRow({ settings, reminderOf }: DayRowProps) {
  const day = useTodayDay(
    settings.timezone ? localDateIn(settings.timezone) : null,
  )
  const blocks = useBlockSettings()
  const save = useSaveBlocks()
  const error = day.error ?? blocks.error
  const rows = day.data && blocks.data ? toBlockRows(day.data, blocks.data) : []

  const toggle = (block: Block) => {
    const row = rows.find((entry) => entry.block === block)
    return row && blocks.data ? (
      <BlockToggle
        row={row}
        onChange={(type) =>
          save.mutate(withBlockType(blocks.data, { block, type }))
        }
      />
    ) : null
  }

  return (
    <SettingsRow
      title={t('settings.day.title')}
      description={t('settings.day.intro')}
    >
      <div className="@container px-5 py-6 sm:px-8">
        {error ? (
          <div role="alert" className="flex flex-col items-start gap-2">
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
        ) : !day.data || !blocks.data ? (
          <div className="grid gap-4 @3xl:grid-cols-5">
            <output className="sr-only">{t('common.pending')}</output>
            {PRAYERS.map((prayer) => (
              <Skeleton
                key={prayer}
                aria-hidden="true"
                className="h-32 w-full @3xl:h-56"
              />
            ))}
          </div>
        ) : day.data.blocks.length === 0 ? (
          <EmptyState title={t('settings.day.empty')} />
        ) : (
          // Wide: five columns whose rows line up (before, the prayer, after).
          <ul className="m-0 grid animate-in fade-in-0 list-none gap-y-6 p-0 @3xl:-mx-3 @3xl:grid-cols-5 @3xl:grid-rows-[repeat(3,auto)] @3xl:gap-0">
            {PRAYERS.map((prayer) => {
              const before = `before_${prayer}` as const
              const after = `after_${prayer}` as const
              return (
                // Narrow: the prayer over its two blocks side by side.
                <li
                  key={prayer}
                  className="grid min-w-0 grid-cols-2 gap-x-3 not-first:border-t not-first:pt-6 @3xl:row-span-3 @3xl:grid-cols-1 @3xl:grid-rows-subgrid @3xl:px-3 @3xl:not-first:border-s @3xl:not-first:border-t-0 @3xl:not-first:pt-0"
                >
                  <div className="col-span-full px-1 pb-3 @3xl:order-2 @3xl:py-4">
                    <h3 className="flex items-baseline justify-between gap-2 text-lg font-semibold">
                      {t(`prayers.${prayer}`)}{' '}
                      <span className="font-num font-normal">
                        {
                          day.data.prayers.find(
                            (entry) => entry.name === prayer,
                          )?.time
                        }
                      </span>
                    </h3>
                    {reminderOf?.(prayer)}
                  </div>
                  <div className="@3xl:order-1">{toggle(before)}</div>
                  <div className="@3xl:order-3">{toggle(after)}</div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </SettingsRow>
  )
}
