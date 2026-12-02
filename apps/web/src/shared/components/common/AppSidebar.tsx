import { Link } from '@tanstack/react-router'
import { DASHBOARD_NAV } from '@/shared/lib/nav'
import { BrandLockup } from './BrandMark'
import { ThemeToggle } from './ThemeToggle'

/** Dashboard navigation: ink rail with the tis3a lockup (docs/brand). */
export function AppSidebar() {
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground">
      <Link to="/" className="rounded-md p-1">
        <BrandLockup />
      </Link>
      <nav aria-label="القائمة الرئيسية" className="flex flex-1 flex-col gap-1">
        {DASHBOARD_NAV.map(({ label, to, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true }}
            className="flex items-center gap-3 rounded-md px-3 py-2 paragraph-sm hover:bg-sidebar-accent data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
      <ThemeToggle />
    </aside>
  )
}
