import { render, screen } from '@testing-library/react-native'
import { BrandMark } from '@/shared/components/common/BrandMark'

describe('BrandMark', () => {
  it('renders the mark with its accessible name', async () => {
    await render(<BrandMark label="تسعة" />)

    expect(screen.getByLabelText('تسعة')).toBeTruthy()
  })
})
