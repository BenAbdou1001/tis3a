import type { Block } from '@tis3a/contracts'
import type { ReactNode } from 'react'
import { t } from '@/shared/i18n/t'
import { prayerBefore } from '@/shared/lib/blocks'

interface BlockHeadProps {
  block: Block
  /** `HH:MM` of the prayer the block starts after; empty while it is not known. */
  time: string
  children: ReactNode
}

/** The head of a block's column in a calendar of the week. A prayer stands on the line between its two columns. */
export function BlockHead({ block, time, children }: BlockHeadProps) {
  const prayer = prayerBefore(block)
  return (
    <th
      scope="col"
      className="relative px-2 pt-16 pb-3 text-start align-top font-normal"
    >
      {prayer ? (
        <>
          <span className="absolute start-0 top-0 flex w-0 justify-center">
            <span className="flex flex-col items-center whitespace-nowrap">
              <span className="leading-6 font-medium">
                {t(`prayers.${prayer}`)}
              </span>{' '}
              <span className="font-num text-[13px] leading-5 text-muted-foreground">
                {time}
              </span>
            </span>
          </span>
          <span
            aria-hidden="true"
            className="absolute -start-1 top-12 size-2 rounded-full bg-foreground"
          />
          <span
            aria-hidden="true"
            className="absolute -start-px top-13 bottom-0 w-0.5 bg-muted-foreground/30"
          />
        </>
      ) : null}
      {children}
    </th>
  )
}
