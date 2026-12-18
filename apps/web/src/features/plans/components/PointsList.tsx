import { useEffect, useRef } from 'react'
import { FOCUS_POINTS } from '@tis3a/contracts'
import { Plus, Trash2 } from 'lucide-react'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { NineRing } from '@/shared/components/common/NineRing'
import { Stepper } from '@/shared/components/common/Stepper'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { t } from '@/shared/i18n/t'
import { plannedMinutes } from '../lib/allocation'
import { AREA_NAME_MAX_LENGTH } from '../lib/schema'
import type { PlanRow } from '../types'

interface PointsListProps {
  rows: readonly PlanRow[]
  points: Readonly<Record<string, number>>
  total: number
  weeklyTargetMinutes: number
  /** This week's points, shown under each area in `next` mode. */
  previous: Readonly<Record<string, number>> | null
  onPointsChange: (key: string, points: number) => void
  onDraftRename: (key: string, name: string) => void
  onDraftRemove: (key: string) => void
  onDraftAdd: () => void
}

/** One row per area and draft: dot, name, ~hours, the points stepper and its mini ring; then "add area". */
export function PointsList({
  rows,
  points,
  total,
  weeklyTargetMinutes,
  previous,
  onPointsChange,
  onDraftRename,
  onDraftRemove,
  onDraftAdd,
}: PointsListProps) {
  const lastDraft = useRef<HTMLInputElement>(null)
  // Removing a draft unmounts its button: focus moves to "add area".
  const addButton = useRef<HTMLButtonElement>(null)
  const draftCount = rows.filter((row) => row.draft).length
  const added = useRef(draftCount)
  // Focus the name of a draft just added (not one already there on mount).
  useEffect(() => {
    if (draftCount > added.current) {
      lastDraft.current?.focus()
    }
    added.current = draftCount
  }, [draftCount])

  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 ? (
        <EmptyState
          title={t('plans.points.emptyTitle')}
          description={t('plans.points.emptyDescription')}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row, index) => {
            const value = points[row.key] ?? 0
            const name = row.name.trim() || t('plans.points.newArea')
            const hours = plannedMinutes(value, weeklyTargetMinutes) / 60
            return (
              <li
                key={row.key}
                className="flex flex-wrap items-center gap-x-3 gap-y-2"
              >
                <Dot swatch={row.swatch} />
                <div className="flex min-w-36 flex-1 flex-col">
                  {row.draft ? (
                    <div className="flex items-center gap-1">
                      <Input
                        ref={index === rows.length - 1 ? lastDraft : undefined}
                        aria-label={t('plans.points.draftName')}
                        placeholder={t('plans.points.draftPlaceholder')}
                        autoComplete="off"
                        maxLength={AREA_NAME_MAX_LENGTH}
                        className="h-11"
                        value={row.name}
                        onChange={(event) =>
                          onDraftRename(row.key, event.target.value)
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        aria-label={t('plans.points.removeDraft')}
                        onClick={() => {
                          onDraftRemove(row.key)
                          addButton.current?.focus()
                        }}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  ) : (
                    <span className="text-sm font-medium">{row.name}</span>
                  )}
                  {previous && !row.draft ? (
                    <span className="text-xs text-muted-foreground">
                      {t('plans.points.thisWeek', {
                        points: previous[row.key] ?? 0,
                      })}
                    </span>
                  ) : null}
                </div>
                <span className="w-14 text-end text-xs text-muted-foreground">
                  {t('plans.points.hours', { hours })}
                </span>
                <span aria-hidden="true">
                  <NineRing value={value} className="size-6" />
                </span>
                <Stepper
                  label={t('plans.points.area', { area: name })}
                  value={value}
                  max={value + FOCUS_POINTS - total}
                  onChange={(next) => onPointsChange(row.key, next)}
                />
              </li>
            )
          })}
        </ul>
      )}
      <div>
        <Button
          type="button"
          variant="ghost"
          ref={addButton}
          className="min-h-11"
          onClick={onDraftAdd}
        >
          <Plus aria-hidden="true" />
          {t('plans.points.addArea')}
        </Button>
      </div>
    </div>
  )
}
