import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { RowsSkeleton } from '@/shared/components/common/RowsSkeleton'
import { DragGrip } from '@/shared/components/common/DragGrip'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { useListMotion } from '@/shared/hooks/use-list-motion'
import { errorMessage, t } from '@/shared/i18n/t'
import { useMoveArea } from '../api/mutations'
import { useAreas } from '../api/queries'
import { AreaEditorDialog } from './AreaEditorDialog'

const MOVES = [
  { step: -1, label: 'areas.subs.moveUp', Icon: ChevronUp },
  { step: 1, label: 'areas.subs.moveDown', Icon: ChevronDown },
] as const

/** The areas in Settings → مجالاتك وأسبوعك: their order, each with Edit, and "إضافة مجال". */
export function AreasSettingsList() {
  const areas = useAreas()
  const move = useMoveArea()
  const rows = useListMotion<HTMLUListElement>()
  const [editing, setEditing] = useState<{ id?: string } | null>(null)
  const add = (
    <Button
      variant="ghost"
      className="min-h-11 self-start"
      onClick={() => setEditing({})}
    >
      <Plus aria-hidden="true" />
      {t('areas.list.add')}
    </Button>
  )

  return (
    <div className="flex flex-col gap-1">
      {areas.error ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-destructive">
            {t('areas.list.failed')} {errorMessage(areas.error)}
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => void areas.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : !areas.data ? (
        <output aria-busy="true" aria-label={t('common.pending')}>
          <RowsSkeleton />
        </output>
      ) : areas.data.length === 0 ? (
        <EmptyState
          title={t('areas.list.empty')}
          description={t('areas.list.emptyDescription')}
          action={add}
        />
      ) : (
        <>
          <ul
            ref={rows}
            className="relative m-0 flex animate-in fade-in-0 list-none flex-col p-0"
          >
            {areas.data.map((area, index) => (
              <li key={area.id} className="flex min-h-14 items-center">
                <DragGrip
                  onMove={(from, to) => {
                    const moved = areas.data[from]
                    if (moved) {
                      move.mutate({ id: moved.id, position: to })
                    }
                  }}
                />
                <Dot swatch={area.swatch} className="me-3" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm wrap-anywhere font-medium">
                    {area.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t('areas.list.subs', {
                      count: area.subCategories.length,
                    })}
                  </span>
                </span>
                {/* They stay focusable at the ends (`aria-disabled`), so focus is not lost after a move. */}
                {MOVES.map(({ step, label, Icon }) => {
                  const position = index + step
                  const end = position < 0 || position >= areas.data.length
                  return (
                    <Button
                      key={step}
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-11 text-muted-foreground aria-disabled:opacity-50"
                      aria-label={t(label, { name: area.name })}
                      aria-disabled={end}
                      onClick={() =>
                        end ? undefined : move.mutate({ id: area.id, position })
                      }
                    >
                      <Icon aria-hidden="true" />
                    </Button>
                  )
                })}
                <Button
                  variant="ghost"
                  className="min-h-11 max-sm:px-2"
                  aria-label={t('areas.list.open', { area: area.name })}
                  onClick={() => setEditing({ id: area.id })}
                >
                  {t('areas.list.edit')}
                </Button>
              </li>
            ))}
          </ul>
          {add}
        </>
      )}
      <AreaEditorDialog
        open={editing !== null}
        areaId={editing?.id}
        onOpenChange={(open) => (open ? undefined : setEditing(null))}
      />
    </div>
  )
}
