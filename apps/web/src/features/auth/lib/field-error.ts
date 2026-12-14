import { t } from '@/shared/i18n/t'
import type { MessageKey } from '@/shared/i18n/t'

/** What `fieldError` reads from a TanStack Form field. */
interface FieldLike {
  state: { meta: { errors: readonly unknown[]; isBlurred: boolean } }
  form: { state: { submissionAttempts: number } }
}

/**
 * The first validation message of a field, translated. None while the person is still typing in it and before the
 * first submit, so a form never opens red and never scolds mid-word. The schemas in ./schemas.ts only use catalogue keys.
 */
export function fieldError(field: FieldLike): string | undefined {
  const { errors, isBlurred } = field.state.meta
  if (!isBlurred && field.form.state.submissionAttempts === 0) {
    return undefined
  }
  for (const error of errors) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      typeof error.message === 'string'
    ) {
      return t(error.message as MessageKey)
    }
  }
  return undefined
}
