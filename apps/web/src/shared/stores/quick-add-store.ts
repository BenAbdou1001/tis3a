import { create } from 'zustand'

interface QuickAddState {
  /** The quick-add dialog of the tasks feature; the top bar and the `n` shortcut open it. */
  open: boolean
  setOpen: (open: boolean) => void
}

export const useQuickAddStore = create<QuickAddState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
