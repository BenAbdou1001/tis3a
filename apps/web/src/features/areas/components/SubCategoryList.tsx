import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useListMotion } from '@/shared/hooks/use-list-motion'
import { t } from '@/shared/i18n/t'

interface SubCategoryListProps {
  count: number
  /** Of the "new sub-category" input; focus goes there after a row is removed. */
  inputId: string
  newName: string
  onNewNameChange: (name: string) => void
  onAdd: (name: string) => void
  /** The rows (`SubCategoryRow`), in order. */
  children: ReactNode
}

// Optional sub-categories: a count, the rows or a calm empty note, then an input that adds one (Enter or the button).
export function SubCategoryList({
  count,
  inputId,
  newName,
  onNewNameChange,
  onAdd,
  children,
}: SubCategoryListProps) {
  const rows = useListMotion<HTMLOListElement>()
  const add = () => {
    const name = newName.trim()
    if (name) {
      onAdd(name)
      onNewNameChange('')
    }
  }
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="flex w-full items-center justify-between text-sm font-medium">
        {t('areas.subs.title')}
        <span className="text-xs font-normal text-muted-foreground">
          {t('areas.subs.count', { count })}
        </span>
      </legend>
      {count === 0 ? (
        <div className="rounded-lg bg-muted/50 p-4 text-center">
          <p className="text-sm">{t('areas.subs.emptyTitle')}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {t('areas.subs.emptyDescription')}
          </p>
        </div>
      ) : (
        <ol ref={rows} className="relative flex flex-col gap-2">
          {children}
        </ol>
      )}
      <div className="flex gap-2">
        <Input
          id={inputId}
          aria-label={t('areas.subs.newName')}
          placeholder={t('areas.subs.newPlaceholder')}
          maxLength={40}
          className="h-11"
          value={newName}
          onChange={(event) => onNewNameChange(event.target.value)}
          onKeyDown={(event) => {
            // Enter adds the sub-category instead of submitting the whole area.
            if (event.key === 'Enter') {
              event.preventDefault()
              add()
            }
          }}
        />
        <Button type="button" variant="outline" className="h-11" onClick={add}>
          <Plus aria-hidden="true" />
          {t('areas.subs.add')}
        </Button>
      </div>
    </fieldset>
  )
}
