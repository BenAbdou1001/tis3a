import { Link } from '@tanstack/react-router'
import { BrandMark } from '@/shared/components/common/BrandMark'
import { t } from '@/shared/i18n/t'
import { Container } from './Container'

// Read once when the module loads: the year does not change while the page is open.
const YEAR = new Date().getFullYear()

export function LandingFooter() {
  return (
    <footer className="text-muted-foreground">
      <Container className="flex h-[84px] items-center justify-between text-[0.9375rem]">
        <span className="flex items-center gap-2.5">
          <BrandMark className="size-6 text-foreground" />
          {t('landing.footer.line')}
        </span>
        <span className="flex items-center gap-5">
          <Link to="/privacy" className="underline-offset-4 hover:underline">
            {t('landing.footer.privacy')}
          </Link>
          <span className="font-num">{YEAR}</span>
        </span>
      </Container>
    </footer>
  )
}
