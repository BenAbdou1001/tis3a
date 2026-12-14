import { t } from '@/shared/i18n/t'

export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <span aria-hidden className="h-px flex-1 bg-border" />
      {t('auth.divider')}
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  )
}
