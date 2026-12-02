import { describe, expect, it } from 'vitest'
import { landingHead } from '@/features/landing'
import { Route } from '@/routes/index'

const meta = landingHead().meta
const value = (key: 'name' | 'property', id: string) =>
  meta.find((tag) => key in tag && tag[key as keyof typeof tag] === id)

describe('landingHead', () => {
  it('sets the Arabic title and the description', () => {
    expect(meta).toContainEqual({ title: 'تسعة · مُتّسَعٌ لما يهمّ' })
    expect(value('name', 'description')).toMatchObject({
      content: expect.stringContaining('الصلوات الخمس'),
    })
  })

  it('sets the Open Graph tags, with a 1200×630 image and the Arabic locale', () => {
    expect(value('property', 'og:title')).toBeDefined()
    expect(value('property', 'og:description')).toBeDefined()
    expect(value('property', 'og:locale')).toMatchObject({ content: 'ar' })
    expect(value('property', 'og:image')).toMatchObject({
      content: '/og/tis3a-og.png',
    })
    expect(value('property', 'og:image:width')).toMatchObject({
      content: '1200',
    })
    expect(value('property', 'og:image:height')).toMatchObject({
      content: '630',
    })
  })

  it('preloads the Arabic font that sets the h1, with crossorigin', () => {
    expect(landingHead().links).toEqual([
      expect.objectContaining({
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
        href: expect.stringContaining('alexandria-arabic'),
      }),
    ])
  })

  it('is the head of the "/" route', () => {
    expect(Route.options.head).toBe(landingHead)
  })
})
