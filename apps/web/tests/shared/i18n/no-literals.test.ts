import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Arabic text lives in src/shared/i18n/ar.ts only; everything else reads it through t().
// Comments may quote Arabic (examples, glossary), so they are removed before the search.
const ARABIC = /[؀-ۿ]/
const CATALOGUE = 'src/shared/i18n/ar.ts'

describe('Arabic literals', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .map((file) => `src/${file}`)
    .filter((file) => /\.tsx?$/.test(file) && file !== CATALOGUE)

  it('scans the source tree', () => {
    expect(files.length).toBeGreaterThan(20)
  })

  it.each(files)('%s has none outside comments', (file) => {
    const code = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
    expect(code).not.toMatch(ARABIC)
  })
})
