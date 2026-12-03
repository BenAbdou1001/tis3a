import { BrandMark } from '@/shared/components/common/BrandMark'
import { copy } from '../copy'
import { Container } from './Container'

// Read once when the module loads: the year does not change while the page is open.
const YEAR = new Date().getFullYear()

export function LandingFooter() {
  return (
    <footer className="text-muted-foreground">
      <Container className="flex h-[84px] items-center justify-between text-[0.9375rem]">
        <span className="flex items-center gap-2.5">
          <BrandMark className="size-6 text-foreground" />
          {copy.footer.line}
        </span>
        <span className="font-num">{YEAR}</span>
      </Container>
    </footer>
  )
}
