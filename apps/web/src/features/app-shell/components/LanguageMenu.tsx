import { Languages } from 'lucide-react'
import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { LANGUAGE_LETTERS, LANGUAGE_NAMES } from '@/shared/i18n/ar'
import { t } from '@/shared/i18n/t'
import { LOCALES, getLocale, setLocale } from '@/shared/lib/locale'
import type { Locale } from '@/shared/lib/locale'
import { cn } from '@/shared/lib/utils'
import { MENU_ROW } from '../lib/menu-row'
import { ExpandingRow } from './ExpandingRow'

/** The row of the current language; the languages open in a small menu beside it, or under it on small screens. */
export function LanguageMenu() {
  const current = getLocale()
  const isDesktop = useIsDesktop()
  const label = t('shell.language.label')
  const languages = (
    <DropdownMenuRadioGroup
      aria-label={label}
      value={current}
      onValueChange={(locale) => setLocale(locale as Locale)}
      className="flex flex-col gap-1"
    >
      {LOCALES.map((locale) => (
        <DropdownMenuRadioItem
          key={locale}
          value={locale}
          lang={locale}
          // The fill marks the choice, in place of the primitive's dot (its first child).
          className={cn(
            MENU_ROW,
            'data-[state=checked]:bg-accent data-[state=checked]:font-medium data-[state=checked]:text-accent-foreground [&>span:first-child]:hidden',
          )}
        >
          <span aria-hidden="true" className="w-5 text-center">
            {LANGUAGE_LETTERS[locale]}
          </span>
          {LANGUAGE_NAMES[locale]}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  )
  if (!isDesktop) {
    return (
      <ExpandingRow
        icon={Languages}
        label={label}
        value={LANGUAGE_NAMES[current]}
      >
        {languages}
      </ExpandingRow>
    )
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger
        className={cn(
          MENU_ROW,
          'data-[state=open]:bg-background data-[state=open]:text-foreground [&>svg:last-child]:m-0',
          // The arrow points where the menu opens: to the page's side, and to the outer side once the margin of the
          // 1200px page has room for it (94rem).
          'max-[94rem]:ltr:[&>svg:last-child]:rotate-180 min-[94rem]:rtl:[&>svg:last-child]:rotate-180',
        )}
      >
        <Languages className="size-5" aria-hidden="true" />
        {/* The space keeps the label and the value apart for screen readers. */}
        {`${label} `}
        <span className="ms-auto text-muted-foreground">
          {LANGUAGE_NAMES[current]}
        </span>
      </DropdownMenuSubTrigger>
      {/* In a portal: the menu clips what leaves it. */}
      <DropdownMenuPortal>
        <DropdownMenuSubContent
          sideOffset={16}
          className="w-36 rounded-2xl p-2"
        >
          {languages}
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
