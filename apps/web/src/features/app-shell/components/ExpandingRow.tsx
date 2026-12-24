import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Collapse } from '@/shared/components/common/Collapse'
import { DropdownMenuItem } from '@/shared/components/ui/dropdown-menu'
import { cn } from '@/shared/lib/utils'
import { MENU_ROW } from '../lib/menu-row'

interface ExpandingRowProps {
  icon: LucideIcon
  label: string
  /** The current choice, at the end of the row. */
  value: string
  /** The choices, shown under the row while it is open. */
  children: ReactNode
}

/** A row of the account menu that opens its choices under it and keeps the menu open. */
export function ExpandingRow({
  icon: Icon,
  label,
  value,
  children,
}: ExpandingRowProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <DropdownMenuItem
        aria-expanded={open}
        className={MENU_ROW}
        onSelect={(event) => {
          event.preventDefault()
          setOpen(!open)
        }}
      >
        <Icon className="size-5" aria-hidden="true" />
        {/* The space keeps the label and the value apart for screen readers. */}
        {`${label} `}
        <span className="ms-auto text-muted-foreground">{value}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'transition-transform duration-(--motion-move)',
            open && 'rotate-180',
          )}
        />
      </DropdownMenuItem>
      <Collapse open={open}>{children}</Collapse>
    </>
  )
}
