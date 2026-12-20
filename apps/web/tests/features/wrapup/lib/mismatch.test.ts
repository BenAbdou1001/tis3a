import { describe, expect, it } from 'vitest'
import { isMismatch } from '@/features/wrapup/lib/mismatch'

describe('isMismatch', () => {
  it('flags achieved with an open goal task', () => {
    expect(isMismatch('achieved', { done: 1, total: 2 })).toBe(true)
    expect(isMismatch('achieved', { done: 2, total: 2 })).toBe(false)
  })

  it('flags not achieved with every goal task done', () => {
    expect(isMismatch('not', { done: 2, total: 2 })).toBe(true)
    expect(isMismatch('not', { done: 1, total: 2 })).toBe(false)
  })

  it('never flags partly, no verdict or a goal without tasks', () => {
    expect(isMismatch('partly', { done: 0, total: 2 })).toBe(false)
    expect(isMismatch(null, { done: 0, total: 2 })).toBe(false)
    expect(isMismatch('not', { done: 0, total: 0 })).toBe(false)
  })
})
