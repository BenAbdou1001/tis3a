import { BrandLockup } from '@/shared/components/common/BrandMark'
import { LanguageToggle } from '@/shared/components/common/LanguageToggle'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'
import { Container } from './Container'

export function LandingHeader() {
  return (
    <header className="relative z-10">
      <Container className="flex h-[72px] items-center justify-between md:h-[88px]">
        <BrandLockup />
        <div className="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </Container>
    </header>
  )
}
