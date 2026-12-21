import { describe, expect, it } from 'vitest'
import { ar } from '@/shared/i18n/ar'
import { en } from '@/shared/i18n/en'

// C6.1 and the copy rules at the top of ar.ts: calm, no blame, no exclamation marks, no translationese.
function strings(node: object, prefix = ''): [string, string][] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : strings(value as object, `${prefix}${key}.`),
  )
}

const BANNED_AR: [RegExp, string][] = [
  [/!/, 'no exclamation mark'],
  [/فشل/, 'say «تعذّر», never «فشل»'],
  [
    /(^|\s)تمّ?(ت)?(\s|$|،|\.)/,
    'no «تم + مصدر» and no «تمّت»: use the passive or «أُنجزت»',
  ],
  [/الخاص(ة)? ب/, 'use a possessive suffix, not «الخاص بـ»'],
  [/بشكل/, 'use an adverb, not «بشكل»'],
  [/يرجى|الرجاء|قم ب/, 'use the imperative, not «يرجى» or «قم بـ»'],
  [
    /ختم الأسبوع|اختم الأسبوع|خُتم الأسبوع|يُختم الأسبوع/,
    'the weekly wrap-up is «مراجعة الأسبوع»',
  ],
  [/سجل(?!ّ)(?= |$)/, 'the noun is «سجلّ» (with shadda)'],
  [
    /[\u0600-\u06ff] — |— [\u0600-\u06ff]/,
    'join Arabic clauses with «،», not a dash',
  ],
]

const BANNED_EN: [RegExp, string][] = [
  [/!/, 'no exclamation mark'],
  [/\bfail(ed|ure)?\b/i, 'say what happened, not "failed"'],
  [/\b(oops|please|sorry)\b/i, 'no filler'],
  [/something went wrong/i, 'name the problem'],
  [/\b(click|tap) (on|here)\b/i, 'device-neutral verbs: choose, select'],
]

describe('copy rules', () => {
  it.each(strings(ar))('ar %s', (_key, text) => {
    for (const [pattern, rule] of BANNED_AR) {
      expect(text, rule).not.toMatch(pattern)
    }
  })

  it.each(strings(en))('en %s', (_key, text) => {
    for (const [pattern, rule] of BANNED_EN) {
      expect(text, rule).not.toMatch(pattern)
    }
  })
})
