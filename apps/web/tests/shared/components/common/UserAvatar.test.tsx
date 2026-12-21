import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { UserAvatar } from '@/shared/components/common/UserAvatar'

describe('UserAvatar', () => {
  it('shows the first letter without a picture', () => {
    const { container } = render(<UserAvatar name=" سلمى" src={null} />)

    expect(container.querySelector('img')).toBeNull()
    expect(container).toHaveTextContent('س')
  })

  it('shows the picture, and the first letter once it fails to load', () => {
    const { container } = render(
      <UserAvatar name="Salma" src="https://example.com/a.png" />,
    )
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', 'https://example.com/a.png')

    fireEvent.error(img as HTMLImageElement)
    expect(container.querySelector('img')).toBeNull()
    expect(container).toHaveTextContent('S')
  })
})
