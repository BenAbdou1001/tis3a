import { render, screen } from '@testing-library/react-native'
import { EmptyState } from '@/shared/components/common/EmptyState'

describe('EmptyState', () => {
  it('shows the title and description', async () => {
    await render(<EmptyState title="لا شيء" description="بعد" />)

    expect(screen.getByText('لا شيء')).toBeTruthy()
    expect(screen.getByText('بعد')).toBeTruthy()
  })
})
