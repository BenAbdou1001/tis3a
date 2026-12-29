interface FactsProps {
  facts: { label: string; value: string }[]
}

/** Three figures at the foot of the panel; on phones a short list. */
export function Facts({ facts }: FactsProps) {
  return (
    <dl className="mt-4 grid gap-2.5 border-t pt-4.5 lg:mt-auto lg:grid-cols-3 lg:gap-5 lg:border-t-0 lg:pt-6.5">
      {facts.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-w-0 items-baseline justify-between gap-4 lg:flex-col lg:items-start lg:gap-0"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-[17px] font-medium tabular-nums lg:text-xl">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
