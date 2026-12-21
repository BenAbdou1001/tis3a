import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LandingPage } from '@/features/landing'
import { renderWithRouter } from '../../../mocks/render-with-router'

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

  it('has exactly one h1, with the tagline', async () => {
    await renderWithRouter(<LandingPage />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('مُتّسَعٌ لما يهمّ')
  })

  it('orders its headings: the day, the week, the close, then the four principles', async () => {
    await renderWithRouter(<LandingPage />)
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

  it('describes the example day in a labelled figure that names the prayers and their times', async () => {
    await renderWithRouter(<LandingPage />)
    const day = screen.getByRole('figure', { name: /مثال ليوم واحد/ })
    for (const text of ['الفجر 04:30', 'الظهر 13:10', 'العصر 17:15']) {
      expect(day).toHaveAccessibleName(expect.stringContaining(text))
    }
  })

  it('shows the nine-point ring with its three areas', async () => {
    await renderWithRouter(<LandingPage />)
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

  it('points both "ابدأ الآن" buttons at the sign-in page', async () => {
    await renderWithRouter(<LandingPage />)
    const links = screen.getAllByRole('link', { name: 'ابدأ الآن' })
    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(link).toHaveAttribute('href', '/login')
    }
  })

  it('has no "قريبًا" note any more', async () => {
    await renderWithRouter(<LandingPage />)
    expect(screen.queryByText(/قريبًا/)).toBeNull()
  })

  it('links to no page that does not exist', async () => {
    await renderWithRouter(<LandingPage />)
    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(
      hrefs.every((href) => href === '/login' || href === '/privacy'),
    ).toBe(true)
    expect(hrefs).toContain('/privacy')
    expect(within(document.body).queryByText('لوحة التحكم')).toBeNull()
  })
})
