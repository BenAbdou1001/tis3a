import { useEffect, useRef } from 'react'
import { TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import type { InsightsCard } from '../types'

interface CardPickerProps {
  cards: InsightsCard[]
  active: string
}

/** The cards in small: a row of tiles with their figure, on phones a scrolling row of their names. */
export function CardPicker({ cards, active }: CardPickerProps) {
  const list = useRef<HTMLDivElement>(null)
  // A swipe on the open card moves the choice too: keep its name in view.
  useEffect(() => {
    const row = list.current
    const tab = row?.querySelector<HTMLElement>('[data-state=active]')
    if (row && tab) {
      row.scrollLeft = tab.offsetLeft + (tab.offsetWidth - row.clientWidth) / 2
    }
  }, [active])
  return (
    <TabsList
      ref={list}
      aria-label={t('insights.cards')}
      className="relative -mx-4 w-auto items-stretch justify-start gap-2 overflow-x-auto rounded-none bg-transparent px-4 py-1.5 [scrollbar-width:none] group-data-[orientation=horizontal]/tabs:h-auto lg:mx-0 lg:gap-3 lg:overflow-visible lg:p-0"
    >
      {cards.map((card) => (
        // The surface is on the inner box: the trigger's own open and dark styles would win over it.
        <TabsTrigger
          key={card.id}
          value={card.id}
          className="h-auto min-w-0 flex-none rounded-full border-0 bg-transparent! p-0 text-foreground! group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none after:hidden lg:flex-1 lg:rounded-[22px]"
        >
          <span
            className={cn(
              'flex h-11 w-full min-w-0 flex-col items-start justify-center rounded-full px-4.5 text-base font-normal transition-shadow lg:h-23 lg:rounded-[22px] lg:px-5.5',
              card.surface,
              card.id === active &&
                'font-medium ring-3 ring-primary ring-offset-2 ring-offset-background lg:ring-offset-3',
            )}
          >
            <span
              className={cn(
                'max-w-full truncate',
                card.id === active ? 'lg:text-[19px]' : 'lg:text-[15px]',
              )}
            >
              {card.title}
            </span>
            {card.id === active ? null : (
              <span className="hidden max-w-full truncate text-[19px] font-medium tabular-nums lg:block">
                {card.figure}
              </span>
            )}
          </span>
        </TabsTrigger>
      ))}
    </TabsList>
  )
}
