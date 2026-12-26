export type ShellPage = 'today' | 'week' | 'insights' | 'settings' | 'wrapup'

/** Who is signed in, for the account menu, and the way out. The route fills it from the auth feature. */
export interface AccountSession {
  id: string
  name: string
  email: string
  /** The picture from Google, `null` without one. */
  avatarUrl: string | null
  onSignOut: () => void
  signingOut: boolean
}

// Generator scaffold; the shell has no server data yet.
export interface AppShell {
  id: string
}
