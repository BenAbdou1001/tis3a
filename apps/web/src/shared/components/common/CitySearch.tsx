import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { t } from '@/shared/i18n/t'

export interface CityOption {
  /** Unique among the options; handed back by `onSelect`. */
  key: string
  /** "City، Country". */
  label: string
}

interface CitySearchProps {
  /** What is typed. The caller debounces it and loads the options. */
  value: string
  onValueChange: (value: string) => void
  /** `undefined` until a search has run for `searchable` text. */
  options: readonly CityOption[] | undefined
  /** The typed text is long enough to search (2 characters). */
  searchable: boolean
  pending: boolean
  /** The message of a failed search. */
  error?: string
  onRetry: () => void
  onSelect: (key: string) => void
  /** Move focus to the box when it appears (after the user asked for it). */
  focusOnMount?: boolean
}

const MAX_ROWS = 8

/**
 * A city search box over a list of buttons: a tap or a click picks on every device (a `<select size>` turns into a
 * collapsed picker on phones, where a pick fires no click). ArrowDown in the box enters the list, arrows move, Enter or a
 * click picks, Escape returns to the box. Shared by onboarding and Settings; it loads nothing itself.
 */
export function CitySearch({
  value,
  onValueChange,
  options,
  searchable,
  pending,
  error,
  onRetry,
  onSelect,
  focusOnMount,
}: CitySearchProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const shown = searchable && options ? options.slice(0, MAX_ROWS) : []

  useEffect(() => {
    if (focusOnMount) {
      inputRef.current?.focus()
    }
  }, [focusOnMount])

  // The caller decides where focus goes next: refocusing the box here kept a phone's keyboard over the result.
  const pick = (key: string) => {
    if (key) {
      onSelect(key)
    }
  }

  const buttons = () => [...(listRef.current?.querySelectorAll('button') ?? [])]

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && shown.length > 0) {
      event.preventDefault()
      buttons()[0]?.focus()
    }
  }

  // Enter and a click are the buttons' own; the arrows move between them, Escape goes back to the box.
  const onListKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const all = buttons()
    const at = all.indexOf(event.currentTarget)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = at + (event.key === 'ArrowDown' ? 1 : -1)
      if (next < 0) {
        inputRef.current?.focus()
      } else {
        all[Math.min(next, all.length - 1)]?.focus()
      }
    } else if (event.key === 'Escape') {
      inputRef.current?.focus()
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{t('common.citySearch.label')}</Label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          id={id}
          type="search"
          autoComplete="off"
          aria-describedby={hintId}
          className="h-11 ps-10"
          placeholder={t('common.citySearch.placeholder')}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={onInputKeyDown}
        />
      </div>
      <p id={hintId} className="text-sm text-muted-foreground">
        {t('common.citySearch.hint')}
      </p>

      {shown.length > 0 ? (
        <ul
          ref={listRef}
          aria-label={t('common.citySearch.results')}
          className="m-0 flex list-none flex-col rounded-lg border bg-popover p-1 text-popover-foreground"
        >
          {shown.map((option) => (
            <li key={option.key}>
              <button
                type="button"
                className="flex min-h-11 w-full items-center rounded-md px-3 text-start text-sm outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                onClick={() => pick(option.key)}
                onKeyDown={onListKeyDown}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {searchable && pending ? (
        <output className="text-sm text-muted-foreground">
          {t('common.citySearch.pending')}
        </output>
      ) : null}
      {searchable && error ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-destructive">{error}</p>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={onRetry}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : null}
      {searchable && !pending && !error && options?.length === 0 ? (
        <EmptyState
          title={t('common.citySearch.emptyTitle')}
          description={t('common.citySearch.emptyDescription')}
        />
      ) : null}
    </div>
  )
}
