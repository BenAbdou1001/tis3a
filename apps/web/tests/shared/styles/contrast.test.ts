import { readFileSync } from 'node:fs'
import { SWATCHES } from '@tis3a/contracts'
import { describe, expect, it } from 'vitest'

// The brand's contrast must hold in both themes (NFR-13): text pairs reach 4.5:1 (WCAG AA), swatches on a card 3:1
// (dots and bars are graphics). The test reads the tokens from globals.css, so a token changed to a pale value fails.
const css = readFileSync('src/shared/styles/globals.css', 'utf8')

const TEXT_PAIRS = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['muted-foreground', 'popover'],
  ['link', 'background'],
  ['link', 'card'],
  ['link', 'popover'],
  ['destructive-text', 'background'],
  ['destructive-text', 'card'],
  ['destructive-text', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['destructive-foreground', 'destructive'],
  ['success-foreground', 'success'],
  ['warning-foreground', 'warning'],
  ['info-foreground', 'info'],
  ['error-foreground', 'error'],
] as const

function readTokens(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(
      ([, name, hex]) => [name, hex.toLowerCase()],
    ),
  )
}

function themes(source: string) {
  const light = /^:root\s*\{([^}]*)\}/m.exec(source)?.[1]
  const dark = /^:root\.dark\s*\{([^}]*)\}/m.exec(source)?.[1]
  if (!light || !dark) {
    throw new Error('globals.css has no :root / :root.dark token block')
  }
  const lightTokens = readTokens(light)
  return { light: lightTokens, dark: { ...lightTokens, ...readTokens(dark) } }
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/** Every pair that falls short, as "theme: a on b = ratio". */
function failures(source: string): string[] {
  const found: string[] = []
  for (const [theme, tokens] of Object.entries(themes(source))) {
    const check = (fg: string, bg: string, minimum: number) => {
      const front = tokens[fg]
      const back = tokens[bg]
      if (!front || !back) {
        found.push(`${theme}: ${fg} on ${bg} is missing`)
        return
      }
      const ratio = contrast(front, back)
      if (ratio < minimum) {
        found.push(
          `${theme}: ${fg} on ${bg} = ${ratio.toFixed(2)} (< ${minimum})`,
        )
      }
    }
    for (const [fg, bg] of TEXT_PAIRS) {
      check(fg, bg, 4.5)
    }
    for (const swatch of SWATCHES) {
      check(`swatch-${swatch}`, 'card', 3)
      check(`swatch-${swatch}`, 'background', 3)
    }
  }
  return found
}

describe('theme contrast', () => {
  it('holds for every text pair and swatch in both themes', () => {
    expect(failures(css)).toEqual([])
  })

  it('fails when a swatch token becomes pale', () => {
    const pale = css.replace(
      '--swatch-khaki: #8a7a3a',
      '--swatch-khaki: #e8e0c8',
    )
    expect(
      failures(pale).some((line) =>
        line.startsWith('light: swatch-khaki on card'),
      ),
    ).toBe(true)
  })

  it('fails when a text token loses contrast in dark mode', () => {
    const faded = css.replace(
      '--muted-foreground: #8c8b90',
      '--muted-foreground: #3a3a40',
    )
    expect(
      failures(faded).some((line) => line.startsWith('dark: muted-foreground')),
    ).toBe(true)
  })

  it('defines the eight swatches in both themes', () => {
    const { light, dark } = themes(css)
    for (const swatch of SWATCHES) {
      expect(light[`swatch-${swatch}`]).toBeDefined()
      expect(dark[`swatch-${swatch}`]).toBeDefined()
    }
  })
})
