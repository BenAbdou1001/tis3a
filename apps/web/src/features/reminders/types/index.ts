import type { ReminderSettingsDto } from '@tis3a/contracts'

/** The settings as the API returns them: already what the row edits. */
export type ReminderSettings = ReminderSettingsDto

/** The reminder the banner shows. */
export interface DueReminder {
  /** Prayer and day; a dismissal is kept under it. */
  key: string
  /** The prayer's name, e.g. "العصر". */
  prayer: string
  /** Whole minutes left when the API was last asked. */
  minutesTo: number
  /** "HH:MM" at the user's place. */
  time: string
  /** The prayer's instant (ms); the banner goes at it. */
  endsAt: number
}
