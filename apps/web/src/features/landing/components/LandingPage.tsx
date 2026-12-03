import { DaySection } from './DaySection'
import { Hero } from './Hero'
import { LandingFooter } from './LandingFooter'
import { LandingHeader } from './LandingHeader'
import { Principles } from './Principles'
import { WeekSection } from './WeekSection'

export function LandingPage() {
  return (
    <div className="bg-background text-foreground">
      <LandingHeader />
      <main>
        <Hero />
        <DaySection />
        <WeekSection />
        <Principles />
      </main>
      <LandingFooter />
    </div>
  )
}
