import type { InsightsAreaDto } from '@tis3a/contracts'
import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'
import type { Insights, InsightsCard } from '../types'
import { CardPicture } from './CardPicture'

interface OpenCardProps extends ComponentProps<'section'> {
  card: InsightsCard
  insights: Insights
  area: InsightsAreaDto | undefined
}

/** A goal longer than this takes the smaller size, so the card stays a card. */
const LONG_GOAL = 60

/** The chosen card: its picture, its figure and one sentence. This element is what "share" turns into an image. */
export function OpenCard({
  card,
  insights,
  area,
  className,
  ...props
}: OpenCardProps) {
  return (
    <section
      {...props}
      className={cn(
        'flex min-h-109 min-w-0 flex-col rounded-[28px] px-6 pt-6 pb-5 transition-colors duration-(--motion-move) lg:min-h-138 lg:rounded-[32px] lg:px-8 lg:pt-7.5 lg:pb-7',
        card.surface,
        className,
      )}
    >
      <h2 className="text-xl font-medium break-words">{card.title}</h2>
      {card.id === 'goal' ? (
        <p
          className={cn(
            'my-auto py-4 leading-normal font-semibold break-words',
            card.figure.length > LONG_GOAL
              ? 'text-[28px]'
              : 'text-[40px] lg:text-[44px]',
          )}
        >
          {card.figure}
        </p>
      ) : (
        <>
          <div className="flex flex-1 flex-col justify-center py-2.5">
            <CardPicture id={card.id} insights={insights} area={area} />
          </div>
          <p className="text-[38px] leading-normal font-semibold tabular-nums lg:text-[42px]">
            {card.figure}
          </p>
        </>
      )}
      <p className="text-[17px] leading-[1.7] text-balance lg:min-h-14.5">
        {card.sentence}
      </p>
    </section>
  )
}
