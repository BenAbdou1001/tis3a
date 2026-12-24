import { useRef, useState } from 'react'
import type { TouchEvent } from 'react'
import { Tabs, TabsContent } from '@/shared/components/ui/tabs'
import { useReplay } from '@/shared/hooks/use-replay'
import { insightsCards, leadingArea } from '../lib/cards'
import type { Insights, InsightsPeriod } from '../types'
import { CardPicker } from './CardPicker'
import { DetailsPanel } from './DetailsPanel'
import { OpenCard } from './OpenCard'

interface InsightsCardsProps {
  insights: Insights
  period: InsightsPeriod
}

/** Shorter moves of a finger are a tap or a scroll. */
const SWIPE_PX = 48

/** The cards of a period to choose from, the open one, and what stands behind it. */
export function InsightsCards({ insights, period }: InsightsCardsProps) {
  const [cardId, setCardId] = useState('total')
  const [areaId, setAreaId] = useState<string | null>(null)
  const page = useReplay<HTMLDivElement>(cardId)
  const openCard = useRef<HTMLElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const area =
    insights.areas.find((row) => row.areaId === areaId) ?? leadingArea(insights)
  const cards = insightsCards(insights, period, area)
  const index = Math.max(
    0,
    cards.findIndex(({ id }) => id === cardId),
  )
  const card = cards[index]
  if (!card) {
    return null
  }

  const handleTouchEnd = (event: TouchEvent) => {
    const start = touch.current
    const end = event.changedTouches[0]
    touch.current = null
    if (!start || !end) {
      return
    }
    const x = end.clientX - start.x
    if (
      Math.abs(x) < SWIPE_PX ||
      Math.abs(x) < 2 * Math.abs(end.clientY - start.y)
    ) {
      return
    }
    // The next card waits at the end side: a swipe toward the start brings it in.
    const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const next = cards[index + (x > 0 === isRtl ? 1 : -1)]
    if (next) {
      setCardId(next.id)
    }
  }

  return (
    <Tabs
      value={card.id}
      onValueChange={setCardId}
      className="gap-3.5 lg:gap-5"
    >
      <CardPicker cards={cards} active={card.id} />
      <TabsContent
        ref={page}
        value={card.id}
        className="grid min-w-0 grid-cols-1 gap-3 rounded-[32px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:grid-cols-[minmax(0,392px)_minmax(0,1fr)] lg:gap-5"
      >
        <OpenCard
          ref={openCard}
          card={card}
          insights={insights}
          area={area}
          onTouchStart={(event) => {
            const finger = event.touches[0]
            touch.current = finger
              ? { x: finger.clientX, y: finger.clientY }
              : null
          }}
          onTouchEnd={handleTouchEnd}
        />
        <DetailsPanel
          card={card}
          openCard={openCard}
          insights={insights}
          area={area}
          onAreaChange={setAreaId}
        />
      </TabsContent>
    </Tabs>
  )
}
