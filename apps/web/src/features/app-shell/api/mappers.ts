import type { AppShell } from '../types'

// Wire type -> UI type. Identity until the wire shape differs.
export const toAppShell = (wire: AppShell): AppShell => wire
