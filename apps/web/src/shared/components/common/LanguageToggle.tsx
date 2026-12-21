import { Languages } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { LANGUAGE_NAMES } from '@/shared/i18n/ar'
import { getLocale, setLocale } from '@/shared/lib/locale'
import { t } from '@/shared/i18n/t'

// Two languages, so one button: it names the other language in that language's own words ("English", "العربية").
export function LanguageToggle() {
  const other = getLocale() === 'ar' ? 'en' : 'ar'
  const name = LANGUAGE_NAMES[other]

  return (
    <Button
      variant="ghost"
      onClick={() => setLocale(other)}
      lang={other}
      aria-label={t('shell.language.switchTo', { language: name })}
      className="min-h-11 gap-2 px-3"
    >
      <Languages aria-hidden="true" />
      {name}
    </Button>
  )
}
