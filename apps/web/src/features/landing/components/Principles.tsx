import { copy } from '../copy'
import { Container } from './Container'

export function Principles() {
  return (
    <section
      aria-labelledby="principles-title"
      className="bg-foreground text-background"
    >
      <Container className="py-16 md:py-20">
        <h2 id="principles-title" className="sr-only">
          {copy.principles.title}
        </h2>
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {copy.principles.items.map((item) => (
            <li key={item.title} className="border-t border-background pt-5">
              <h3 className="text-xl font-semibold md:text-[1.375rem]">
                {item.title}
              </h3>
              <p className="mt-2.5 leading-loose text-pretty text-background/80">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
