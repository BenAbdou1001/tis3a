import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

  it('tells the story in order, one section per chapter', async () => {
    await renderWithRouter(<LandingPage />)
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      'المشكلة ليست في الوقت.',
      'تسع نقاط، لا أكثر.',
      'يومك على إيقاع الصلاة.',
      'ما تعمله يُكتب وحده.',
      'تغيّرت الأولويات؟ أعِد التوازن.',
      'تسع نقاط. خمس صلوات. أسبوعٌ واضح.',
    ])
  })

  it('lets a block of the day switch between focus and rest', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<LandingPage />)
    const [first] = screen.getAllByRole('button', { pressed: false })
    expect(first).toHaveTextContent('راحة')
    await user.click(first!)
    expect(first).toHaveAttribute('aria-pressed', 'true')
    expect(first).toHaveTextContent('تركيز')
  })

  it('moves points between areas with the slider, and the hours follow', async () => {
    await renderWithRouter(<LandingPage />)
    const line = screen.getByRole('slider', {
      name: 'الحدّ بين العمل والدراسة',
    })
    expect(line).toHaveValue('4')
    fireEvent.change(line, { target: { value: '6' } })
    expect(line).toHaveValue('6')
    // Work went from 4 to 6 points: 12 h 30 min of the 19 h target.
    expect(screen.getByText('12 س 30 د')).toBeInTheDocument()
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
