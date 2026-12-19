import { BLOCKS } from '@tis3a/contracts'
import type { Block } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { useFocusBlocks } from '../api/queries'
import type { WeekView } from '../types'

interface FocusCardProps {
  sessions: WeekView['sessions']
}

/** "متى تركّز": the week's minutes in each focus block, most first; unused focus blocks named on one line. */
export function FocusCard({ sessions }: FocusCardProps) {
  // Until the settings load (or if they fail), every block that holds a session counts: the card never blocks the page.
  const focus = useFocusBlocks().data
  const minutes = new Map<Block, number>()
  for (const session of sessions) {
    minutes.set(
      session.block,
      (minutes.get(session.block) ?? 0) + session.minutes,
    )
  }
  const isFocus = (block: Block) =>
    focus ? focus.includes(block) : minutes.has(block)
  const used = BLOCKS.filter(
    (block) => isFocus(block) && minutes.has(block),
  ).sort((a, b) => (minutes.get(b) ?? 0) - (minutes.get(a) ?? 0))
  const unused = BLOCKS.filter((block) => isFocus(block) && !minutes.has(block))
  const max = Math.max(1, ...used.map((block) => minutes.get(block) ?? 0))
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="text-base font-medium">{t('week.focus.title')}</h2>
      {used.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('week.focus.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {used.map((block) => {
            const value = minutes.get(block) ?? 0
            return (
              <li
                key={block}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm"
              >
                <span>{t(`blocks.${block}`)}</span>
                <span
                  aria-hidden="true"
                  className="block h-2 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ inlineSize: `${(value / max) * 100}%` }}
                  />
                </span>
                <span>{duration(value)}</span>
              </li>
            )
          })}
        </ul>
      )}
      {/* Only once a block was used: a week with no session yet (next week) has nothing to compare. */}
      {focus && used.length > 0 && unused.length > 0 ? (
        <p className="border-t pt-2.5 text-xs text-muted-foreground">
          {t('week.focus.unused', {
            blocks: unused
              .map((block) => t(`blocks.${block}`))
              .join(t('common.listSeparator')),
          })}
        </p>
      ) : null}
    </section>
  )
}
