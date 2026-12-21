import { Action } from './Action'
import { Adapt } from './Adapt'
import { Closing } from './Closing'
import { Hero } from './Hero'
import { LandingFooter } from './LandingFooter'
import { LandingHeader } from './LandingHeader'
import { NinePoints } from './NinePoints'
import { Realize } from './Realize'
import { Rhythm } from './Rhythm'

/**
 * One story, each chapter in its own form: chaos to throw aside (hero), awareness in type (realize), direction held
 * in place (nine points), rhythm walked sideways (the day), action played like a recording, adaptability by hand,
 * then clarity (closing).
 */
export function LandingPage() {
  return (
    <div className="bg-background text-foreground">
      <LandingHeader />
      <main>
        <Hero />
        <Realize />
        <NinePoints />
        <Rhythm />
        <Action />
        <Adapt />
        <Closing />
      </main>
      <LandingFooter />
    </div>
  )
}
