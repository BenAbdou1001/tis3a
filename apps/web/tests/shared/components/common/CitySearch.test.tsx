import { render, screen } from '@testing-library/react'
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
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.type(input, 'ل')
    expect(screen.getAllByRole('option')).toHaveLength(2)
    expect(screen.getByRole('listbox', { name: 'نتائج البحث' })).toBeVisible()
  })

  it('takes focus when asked to', () => {
    render(<Harness focusOnMount />)

    expect(screen.getByRole('searchbox', { name: 'المدينة' })).toHaveFocus()
  })

  it('enters the list with ArrowDown and picks the highlighted option with Enter', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<Harness onSelect={onSelect} />)
    await user.type(screen.getByRole('searchbox', { name: 'المدينة' }), 'ال')

    await user.keyboard('{ArrowDown}')
    const list = screen.getByRole('listbox')
    expect(list).toHaveFocus()
    expect(screen.getAllByRole('option')[0]).toHaveProperty('selected', true)
    // The arrows between options are the browser's own; jsdom has none, so move the highlight directly.
    ;(list as HTMLSelectElement).selectedIndex = 1
    expect(onSelect).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')

    expect(onSelect).toHaveBeenCalledWith('b')
  })

  it('goes back to the box on Escape', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const input = screen.getByRole('searchbox', { name: 'المدينة' })
    await user.type(input, 'ال{ArrowDown}{Escape}')

    expect(input).toHaveFocus()
  })

  it('picks an option with a click', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<Harness onSelect={onSelect} />)
    await user.type(screen.getByRole('searchbox', { name: 'المدينة' }), 'ال')
    await user.click(screen.getByRole('option', { name: 'الجزائر، فرنسا' }))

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
