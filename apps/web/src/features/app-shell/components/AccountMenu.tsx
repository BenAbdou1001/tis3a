import { Link } from '@tanstack/react-router'
import { Settings, User } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { copy } from '../copy'

// Settings is not a tab: it lives here. TODO(W1.3): the profile (name, email) and sign out join this menu.
export function AccountMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={copy.account.label}
          className="size-11 shrink-0 rounded-full bg-card"
        >
          <User className="size-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem asChild className="min-h-11 gap-2.5">
          <Link to="/settings">
            <Settings className="size-[18px]" aria-hidden="true" />
            {copy.account.settings}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
