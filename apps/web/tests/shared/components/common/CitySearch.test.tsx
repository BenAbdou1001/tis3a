import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { CitySearch } from '@/shared/components/common/CitySearch'
import type { CityOption } from '@/shared/components/common/CitySearch'

const options: CityOption[] = [
  { key: 'a', label: 'الجزائر، الجزائر' },
  { key: 'b', label: 'الجزائر، فرنسا' },
]

function Harness({
  results = options,
  onSelect = () => {},
  pending = false,
  error,
  focusOnMount,
}: {
  results?: CityOption[]
  onSelect?: (key: string) => void
  pending?: boolean
  error?: string
  focusOnMount?: boolean
}) {
  const [value, setValue] = useState('')
  return (
    <CitySearch
      value={value}
      onValueChange={setValue}
      options={value.length >= 2 ? results : undefined}
      searchable={value.length >= 2}
      pending={pending}
      error={error}
      onRetry={() => {}}
      onSelect={onSelect}
      focusOnMount={focusOnMount}
    />
  )
}

describe('CitySearch', () => {
  it('is a labelled search box with no results until two characters are typed', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const input = screen.getByRole('searchbox', { name: 'المدينة' })

    await user.type(input, 'ا')
    expect(screen.queryByRole('list')).toBeNull()
    await user.type(input, 'ل')
    const list = screen.getByRole('list', { name: 'نتائج البحث' })
    expect(within(list).getAllByRole('button')).toHaveLength(2)
  })

  it('takes focus when asked to', () => {
    render(<Harness focusOnMount />)

    expect(screen.getByRole('searchbox', { name: 'المدينة' })).toHaveFocus()
  })

  it('moves through the results with the arrows and picks with Enter', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<Harness onSelect={onSelect} />)
    await user.type(screen.getByRole('searchbox', { name: 'المدينة' }), 'ال')
    const [first, second] = within(
      screen.getByRole('list', { name: 'نتائج البحث' }),
    ).getAllByRole('button')

    await user.keyboard('{ArrowDown}')
    expect(first).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(second).toHaveFocus()
    expect(onSelect).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')

    expect(onSelect).toHaveBeenCalledWith('b')
  })

  it('goes back to the box on Escape, or ArrowUp from the first result', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const input = screen.getByRole('searchbox', { name: 'المدينة' })
    await user.type(input, 'ال{ArrowDown}{Escape}')
    expect(input).toHaveFocus()

    await user.keyboard('{ArrowDown}{ArrowUp}')
    expect(input).toHaveFocus()
  })

  // A tap on a phone is a click on the button: no native picker in between.
  it('picks a result with a click or a tap', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<Harness onSelect={onSelect} />)
    await user.type(screen.getByRole('searchbox', { name: 'المدينة' }), 'ال')
    await user.click(screen.getByRole('button', { name: 'الجزائر، فرنسا' }))

    expect(onSelect).toHaveBeenCalledWith('b')
  })

  it('shows pending, empty and error states for a searchable text', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Harness pending />)
    await user.type(screen.getByRole('searchbox', { name: 'المدينة' }), 'ال')
    expect(screen.getByRole('status')).toHaveTextContent('جارٍ البحث…')

    rerender(<Harness results={[]} />)
    expect(screen.getByText('لم نجد مدينة بهذا الاسم')).toBeVisible()

    rerender(<Harness error="تعذّر" />)
    expect(screen.getByRole('alert')).toHaveTextContent('تعذّر')
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeVisible()
  })
})
