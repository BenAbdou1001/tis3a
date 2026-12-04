import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppPending } from '@/features/app-shell'

describe('AppPending', () => {
  it('marks the page busy while it loads', () => {
    const { container } = render(<AppPending />)

    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true')
  })
})
