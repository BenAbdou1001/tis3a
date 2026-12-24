import { Check } from 'lucide-react'

interface TaskTicksProps {
  tasks: string[]
}

/** Finished tasks, two in a row on desktop. */
export function TaskTicks({ tasks }: TaskTicksProps) {
  return tasks.length > 0 ? (
    <ul className="mt-3 grid list-none gap-x-6 gap-y-3 p-0 lg:mt-4 lg:grid-cols-2">
      {[...new Set(tasks)].map((task) => (
        <li key={task} className="flex min-w-0 items-start gap-2.5">
          <Check
            aria-hidden="true"
            strokeWidth={2.6}
            className="mt-0.5 size-5 shrink-0 text-primary"
          />
          <span className="line-clamp-2 min-w-0 break-words">{task}</span>
        </li>
      ))}
    </ul>
  ) : null
}
