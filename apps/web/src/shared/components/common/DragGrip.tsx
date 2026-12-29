import { GripVertical } from 'lucide-react'
import { dragReorder } from '@/shared/lib/drag-reorder'

/** The handle of a row that can be dragged to another place. For a pointer only: the row's arrows serve the keyboard. */
export function DragGrip({
  onMove,
}: {
  onMove: (from: number, to: number) => void
}) {
  return (
    <span
      aria-hidden="true"
      data-grip
      onPointerDown={(event) => dragReorder(event, onMove)}
      className="flex h-11 w-7 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground select-none active:cursor-grabbing"
    >
      <GripVertical className="size-4" />
    </span>
  )
}
