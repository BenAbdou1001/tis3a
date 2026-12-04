import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'

vi.mock('@/integrations/observability', () => ({ captureError: vi.fn() }))

describe('ErrorBoundary', () => {
  it('shows the error message and retries on request', async () => {
    const reset = vi.fn()
    render(<ErrorBoundary error={new Error('boom')} reset={reset} />)

    expect(screen.getByText('حدث خطأ غير متوقع')).toBeVisible()
    await userEvent.click(
      screen.getByRole('button', { name: 'إعادة المحاولة' }),
    )

    expect(reset).toHaveBeenCalledOnce()
  })
})
