import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PrivacyPage } from '@/features/legal'
import { t } from '@/shared/i18n/t'
import { renderWithRouter } from '../../../mocks/render-with-router'

describe('PrivacyPage', () => {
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

  it('has one h1 and the nine policy sections', async () => {
    await renderWithRouter(<PrivacyPage />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(9)
  })

  it('states the Google Limited Use commitment and gives a contact address', async () => {
    await renderWithRouter(<PrivacyPage />)
    expect(screen.getByText(t('legal.privacy.google.body'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /@/ })).toHaveAttribute(
      'href',
      expect.stringMatching(/^mailto:/),
    )
  })
})
