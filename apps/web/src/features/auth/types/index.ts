/** Where a successful sign-in lands: first-run users go through onboarding. */
export type SignedInDestination = '/onboarding' | '/today'

/** A failed submit, ready to show: on one field when the server named it, else on the whole form. */
export interface FormFailure {
  field: 'email' | null
  message: string
}
