import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LandingPage } from '@/features/landing'

describe('LandingPage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      clear: () => {},
    })
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  })

  it('has exactly one h1, with the tagline', () => {
    render(<LandingPage />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('مُتّسَعٌ لما يهمّ')
  })

  it('orders its headings: the day, the week, the close, then the four principles', () => {
    render(<LandingPage />)
    const h2s = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(h2s).toEqual([
      'يومُك يتقسّم عند الصلوات الخمس.',
      'وأسبوعُك له تسع نقاط.',
      'وبعد العشاء تُغلق يومك.',
      'وما يجعله هادئًا',
    ])
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4)
  })

  it('describes the example day in a labelled figure that names the prayers and their times', () => {
    render(<LandingPage />)
    const day = screen.getByRole('figure', { name: /مثال ليوم واحد/ })
    for (const text of ['الفجر 04:30', 'الظهر 13:10', 'العصر 17:15']) {
      expect(day).toHaveAccessibleName(expect.stringContaining(text))
    }
  })

  it('shows the nine-point ring with its three areas', () => {
    render(<LandingPage />)
    expect(screen.getByRole('img', { name: '9 من 9' })).toBeInTheDocument()
    for (const [name, points] of [
      ['العمل', '4'],
      ['الدراسة', '3'],
      ['الرياضة', '2'],
    ]) {
      const row = screen.getByText(name).closest('li')
      expect(row).toHaveTextContent(points)
    }
  })

  it('points both "ابدأ الآن" buttons at the "قريبًا" note and moves focus there', async () => {
    const user = userEvent.setup()
    render(<LandingPage />)
    const links = screen.getAllByRole('link', { name: 'ابدأ الآن' })
    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(link).toHaveAttribute('href', '#soon')
    }
    const note = screen.getByText('قريبًا · التسجيل لم يُفتح بعد')
    expect(note).toHaveAttribute('id', 'soon')

    await user.click(links[0])
    expect(note).toHaveFocus()

    links[1].focus()
    await user.keyboard('{Enter}')
    expect(note).toHaveFocus()
  })

  it('links to no page that does not exist', () => {
    render(<LandingPage />)
    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(hrefs.every((href) => href === '#soon')).toBe(true)
    expect(within(document.body).queryByText('لوحة التحكم')).toBeNull()
  })
})
