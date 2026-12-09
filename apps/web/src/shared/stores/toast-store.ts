import { create } from 'zustand'

/** How long a plain toast stays; one with an action stays longer so Undo can be reached (PRD E13). */
export const TOAST_MS = 2400
export const TOAST_ACTION_MS = 5000

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastItem {
  /** Grows with every toast, so the toaster can tell a new one from the one it already shows. */
  id: number
  message: string
  action?: ToastAction
  durationMs: number
}

interface ToastState {
  /** The one toast on screen; a newer one replaces it. */
  current: ToastItem | null
  show: (message: string, options?: { action?: ToastAction }) => void
  /** Clears `current` only while it is still toast `id`, so a late close of an old toast never hides a newer one. */
  dismiss: (id: number) => void
}

let lastId = 0

export const useToastStore = create<ToastState>((set) => ({
  current: null,
  show: (message, options) => {
    lastId += 1
    set({
      current: {
        id: lastId,
        message,
        action: options?.action,
        durationMs: options?.action ? TOAST_ACTION_MS : TOAST_MS,
      },
    })
  },
  dismiss: (id) =>
    set((state) => (state.current?.id === id ? { current: null } : state)),
}))

/** Shows `message` for 2.4 s, or 5 s with an action (Undo). Callable from anywhere, handlers and mutations included. */
export function toast(
  message: string,
  options?: { action?: ToastAction },
): void {
  useToastStore.getState().show(message, options)
}
