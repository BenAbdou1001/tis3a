import type { ReactNode } from 'react'
import type { CloseHabit } from '../types'

interface OpenHabitsProps {
  habits: CloseHabit[]
  habitCheck: (habit: CloseHabit) => ReactNode
}

/** The habits a day left undone, each with its check. */
export function OpenHabits({ habits, habitCheck }: OpenHabitsProps) {
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {habits.map((habit) => (
        <li
          key={habit.id}
          className="flex min-h-12 items-center rounded-full bg-card pe-5 text-sm"
        >
          {habitCheck(habit)}
          {habit.name}
        </li>
      ))}
    </ul>
  )
}
