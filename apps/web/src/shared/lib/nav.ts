import { LayoutGrid } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

/** Dashboard sidebar entries. Features add theirs here when their route exists. */
export const DASHBOARD_NAV: readonly NavItem[] = [
  { label: 'الرئيسية', to: '/dashboard', icon: LayoutGrid },
]
