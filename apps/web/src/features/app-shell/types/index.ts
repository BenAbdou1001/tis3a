export type ShellPage = 'today' | 'week' | 'insights' | 'settings' | 'wrapup'

/** Who is signed in, for the account menu, and the way out. The route fills it from the auth feature. */
export interface AccountSession {
  name: string
  email: string
  onSignOut: () => void
  signingOut: boolean
}

// Generator scaffold; the shell has no server data yet.
export interface AppShell {
  id: string
}
