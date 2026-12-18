import { useQuickAddStore } from '@/shared/stores/quick-add-store'
import { useQuickAddShortcut } from '../hooks/use-quick-add-shortcut'
import { TaskEditorDialog } from './TaskEditorDialog'

/** Mounted once by the signed-in layout: the top-bar "+" and the `n` shortcut open it. */
export function QuickAddDialog() {
  const open = useQuickAddStore((state) => state.open)
  const setOpen = useQuickAddStore((state) => state.setOpen)
  useQuickAddShortcut()
  return <TaskEditorDialog open={open} onOpenChange={setOpen} />
}
