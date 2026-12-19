import { create } from 'zustand'

export interface FinishPrompt {
  taskId: string
  taskTitle: string
}

interface FinishPromptState {
  /**
   * "Finished «task»?" after a stop saved a session on an open task. Asked inline on Today, as a dialog elsewhere;
   * the session is already saved, the answer only marks the task done or not.
   */
  pending: FinishPrompt | null
  ask: (prompt: FinishPrompt) => void
  /** Closes the question ("ليس بعد", or a new session starting). */
  answer: () => void
}

export const useFinishPromptStore = create<FinishPromptState>((set) => ({
  pending: null,
  ask: (pending) => set({ pending }),
  answer: () => set({ pending: null }),
}))
