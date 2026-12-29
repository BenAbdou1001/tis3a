import { useRef, useState } from 'react'
import type { TouchEvent } from 'react'
import { Tabs, TabsContent } from '@/shared/components/ui/tabs'
import { useReplay } from '@/shared/hooks/use-replay'
import { canAnimate } from '@/shared/lib/animate'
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
  const openCard = useRef<HTMLElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const area =
    insights.areas.find((row) => row.areaId === areaId) ?? leadingArea(insights)
  const cards = insightsCards(insights, period, area)
  const index = Math.max(
    0,
    cards.findIndex(({ id }) => id === cardId),
  )
  const page = useReplay<HTMLDivElement>(cardId, index)
  const card = cards[index]
  if (!card) {
    return null
  }

  // The next card waits at the end side: a swipe toward the start brings it in.
  const cardToward = (x: number, element: Element) =>
    cards[
      index +
        (x > 0 === (getComputedStyle(element).direction === 'rtl') ? 1 : -1)
    ]

  // The card follows a sideways finger, heavily; past the first or last card it barely gives.
  const handleTouchMove = (event: TouchEvent<HTMLElement>) => {
    const start = touch.current
    const finger = event.touches[0]
    if (!start || !finger || !canAnimate()) {
      return
    }
    const x = finger.clientX - start.x
    if (Math.abs(x) < 2 * Math.abs(finger.clientY - start.y)) {
      return
    }
    const card = event.currentTarget
    card.style.transition = 'none'
    card.style.translate = `${x * (cardToward(x, card) ? 0.3 : 0.08)}px 0`
  }

  const settle = (element: HTMLElement) => {
    element.style.transition = 'translate var(--motion-move) var(--ease-out)'
    element.style.translate = ''
  }

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    settle(event.currentTarget)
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
    const next = cardToward(x, event.currentTarget)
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
          className="touch-pan-y"
          onTouchStart={(event) => {
            const finger = event.touches[0]
            touch.current = finger
              ? { x: finger.clientX, y: finger.clientY }
              : null
          }}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={(event) => {
            touch.current = null
            settle(event.currentTarget)
          }}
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
