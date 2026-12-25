import { Plus } from 'lucide-react'
import type { Block, Swatch } from '@tis3a/contracts'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { useSaveHabit } from '../api/mutations'
import type { Habit } from '../types'

/** Small habits that hang on a prayer: one press adds them. */
const IDEAS = [
  { id: 'quran', block: 'after_fajr', swatch: 'forest' },
  { id: 'sport', block: 'after_asr', swatch: 'ochre' },
  { id: 'book', block: 'after_isha', swatch: 'violet' },
  { id: 'walk', block: 'before_dhuhr', swatch: 'teal' },
] as const satisfies readonly { id: string; block: Block; swatch: Swatch }[]

interface HabitIdeasProps {
  habits: readonly Habit[]
  /** Another habit, in the user's words. */
  onOther: () => void
}

export function HabitIdeas({ habits, onOther }: HabitIdeasProps) {
  const save = useSaveHabit()
  return (
    <div data-guide="habits" className="flex flex-wrap gap-2">
      {IDEAS.map(({ id, block, swatch }) => {
        const name = t(`habits.ideas.${id}`)
        return habits.some((habit) => habit.name === name) ? null : (
          <Button
            key={id}
            type="button"
            variant="outline"
            className="min-h-11 rounded-full px-4"
            disabled={save.isPending}
            onClick={() =>
              save.mutate(
                { name, block, swatch, minutes: 30 },
                { onError: (error) => toast(errorMessage(error)) },
              )
            }
          >
            <Plus aria-hidden="true" />
            {name}
            <span className="text-muted-foreground">
              {t(`blocks.${block}`)}
            </span>
          </Button>
        )
      })}
      <Button
        type="button"
        variant="ghost"
        className="min-h-11 rounded-full px-4"
        onClick={onOther}
      >
        {t('habits.ideas.another')}
      </Button>
    </div>
  )
}
