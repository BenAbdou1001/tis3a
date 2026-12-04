import { describe, expect, it } from 'vitest'
import { toAppShell } from '@/features/app-shell/api/mappers'

describe('toAppShell', () => {
  it('maps the wire shape to the UI type', () => {
    expect(toAppShell({ id: 'a' })).toEqual({ id: 'a' })
  })
})
