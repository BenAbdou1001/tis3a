import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

export interface DetailRow {
  key: string
  cells: [ReactNode, ReactNode, ReactNode, ReactNode?]
}

interface DetailRowsProps {
  rows: DetailRow[]
  /**
   * Desktop shows the cells in one line, phones fold them in two. `figures`: name, figure, two notes. `note`: name, note,
   * figure. `goal`: the text on its own line, then two notes.
   */
  layout: 'figures' | 'note' | 'goal'
}

const LAYOUT: Record<DetailRowsProps['layout'], string> = {
  figures:
    'lg:grid-cols-[1.1fr_1fr_1.1fr_1.2fr] max-lg:[&>:nth-child(2)]:text-end [&>:nth-child(n+3)]:text-muted-foreground max-lg:[&>:nth-child(n+3)]:text-[15px]',
  note: 'lg:grid-cols-[1.2fr_1.2fr_.7fr] [&>:nth-child(2)]:text-muted-foreground max-lg:[&>:nth-child(2)]:row-start-2 max-lg:[&>:nth-child(2)]:text-[15px] max-lg:[&>:nth-child(3)]:col-start-2 max-lg:[&>:nth-child(3)]:row-start-1',
  goal: 'lg:grid-cols-[1.5fr_.7fr_.8fr] max-lg:[&>:first-child]:col-span-2 [&>:nth-child(n+2)]:text-muted-foreground max-lg:[&>:nth-child(n+2)]:text-[15px]',
}

/** Rows under a divider, sharing the height of the panel. */
export function DetailRows({ rows, layout }: DetailRowsProps) {
  return (
    <ul className="m-0 flex list-none flex-col divide-y p-0 lg:flex-1">
      {rows.map(({ key, cells: [first, second, third, fourth] }) => (
        <li
          key={key}
          className={cn(
            'grid min-h-15 grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-4 py-2.5 [&>*]:min-w-0 [&>*]:truncate [&>:last-child]:text-end lg:max-h-19 lg:min-h-13.5 lg:flex-1 lg:py-1',
            LAYOUT[layout],
          )}
        >
          <span>{first}</span>
          <span>{second}</span>
          <span>{third}</span>
          {fourth === undefined ? null : <span>{fourth}</span>}
        </li>
      ))}
    </ul>
  )
}
