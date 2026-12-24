/** `GET /v1/account/export?format=` : one JSON file, or a zip of one CSV per table. */
export const ACCOUNT_EXPORT_FORMATS = ['json', 'csv'] as const
export type AccountExportFormat = (typeof ACCOUNT_EXPORT_FORMATS)[number]

/** The phrase a user types to delete their account (`POST /v1/account/delete`) or all they made (`/start-fresh`). */
export const ACCOUNT_DELETE_CONFIRMATION = 'احذف'

/** Body of `POST /v1/account/delete` and `POST /v1/account/start-fresh`; a wrong phrase answers `account.confirmationMismatch`. */
export interface AccountDeleteRequest {
  confirmation: string
}
