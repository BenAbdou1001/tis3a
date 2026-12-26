import { Link } from '@tanstack/react-router'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'

export function StartLink({ onLapis = false }: { onLapis?: boolean }) {
  return (
    <Button
      asChild
      size="lg"
      className={`h-11 px-8 text-base font-semibold motion-safe:active:scale-[0.97] ${
        onLapis
          ? 'bg-primary-foreground text-(--primary) hover:bg-primary-foreground/90 focus-visible:ring-primary-foreground/60'
          : ''
      }`}
    >
      <Link to="/login">{t('landing.cta')}</Link>
    </Button>
  )
}
