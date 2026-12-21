import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { OnboardingPage } from '@/features/onboarding'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderWithRouter } from '../../../mocks/render-with-router'

describe('OnboardingPage, the intro', () => {
  beforeEach(() => stubBrowserGlobals())
  afterEach(() => restoreBrowserGlobals())

  it('opens on the nine points, says nothing is saved, and can be skipped to the place', async () => {
    await renderWithRouter(<OnboardingPage step="intro" />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'تسع نقاط لأسبوعك' }),
    ).toBeInTheDocument()
    expect(screen.getByText('مثال توضيحي، لا يُحفظ منه شيء')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'تخطّي' })).toHaveAttribute(
      'href',
      '/onboarding?step=place',
    )
  })

  it('moves a point when an area is tapped, and the hours follow', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step="intro" />)
    const sport = screen.getByRole('button', { name: 'أعطِ الرياضة نقطة' })
    expect(sport).toHaveTextContent('2 من 9')
    await user.click(sport)
    expect(sport).toHaveTextContent('3 من 9')
    // The point came from work, the area with the most.
    expect(
      screen.getByRole('button', { name: 'أعطِ العمل نقطة' }),
    ).toHaveTextContent('3 من 9')
  })

  it('walks the three scenes and ends on "Set my city"', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step="intro" />)
    await user.click(screen.getByRole('button', { name: 'التالي' }))
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'يومُك يتبع الصلاة',
      }),
    ).toBeInTheDocument()
    const block = screen.getByRole('button', { name: 'قبل العصر: راحة' })
    await user.click(block)
    expect(block).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'التالي' }))
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'جلساتك تكتب أسبوعك',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'تحديد المدينة' })).toHaveAttribute(
      'href',
      '/onboarding?step=place',
    )
  })
})
