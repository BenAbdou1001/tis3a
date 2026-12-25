import type { ShareFormat } from '@tis3a/contracts'

export const closeKeys = {
  /** The today feature's day: one fetch shared with the page. */
  today: ['today'] as const,
  // Under `today`: a habit check, session, timer or task change (which invalidates `['today']`) refreshes the preview.
  all: ['today', 'close'] as const,
  preview: (date: string) => [...closeKeys.all, 'preview', date] as const,
  // Not under `today`: an image already made stays as it is.
  share: (id: string, format: ShareFormat) =>
    ['share-image', id, format] as const,
}
