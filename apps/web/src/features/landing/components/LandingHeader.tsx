import { BrandLockup } from '@/shared/components/common/BrandMark'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'
import { Container } from './Container'

export function LandingHeader() {
  return (
    <header className="relative z-10">
      <Container className="flex h-[72px] items-center justify-between md:h-[88px]">
        <BrandLockup />
        <ThemeToggle />
      </Container>
    </header>
  )
}
