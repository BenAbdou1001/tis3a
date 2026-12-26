/** Where a successful sign-in lands: first-run users go through onboarding, others return to where they were going. */
export type SignedInDestination = string

/** A failed submit, ready to show: on one field when the server named it, else on the whole form. */
export interface FormFailure {
  field: 'email' | 'current' | null
  message: string
}
