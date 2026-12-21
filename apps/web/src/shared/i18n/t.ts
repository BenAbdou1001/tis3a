import { ar } from './ar'
import type { PluralForms } from './ar'
import { en } from './en'
import { getLocale } from '../lib/locale'
import type { Locale } from '../lib/locale'
import { ApiError } from '../types'

type Join<Prefix extends string, Key extends string> = Prefix extends ''
  ? Key
  : `${Prefix}.${Key}`

type KeysOf<Node, Prefix extends string = ''> = {
  [Key in keyof Node & string]: Node[Key] extends string | PluralForms
    ? Join<Prefix, Key>
    : KeysOf<Node[Key], Join<Prefix, Key>>
}[keyof Node & string]

/** Every catalogue key, e.g. `'shell.nav.today'`. A key that is not in `ar.ts` fails `tsc`. */
export type MessageKey = KeysOf<typeof ar>

type Params = Readonly<Record<string, string | number>>

/** The shape of `ar.ts` with any text: every other language must fill exactly these keys (`tsc` checks it). */
export type Catalogue<Node = typeof ar> = {
  readonly [Key in keyof Node]: Node[Key] extends string
    ? string
    : Node[Key] extends PluralForms
      ? PluralForms
      : Catalogue<Node[Key]>
}

const catalogues: Record<Locale, Catalogue> = { ar, en }
const plurals: Record<Locale, Intl.PluralRules> = {
  ar: new Intl.PluralRules('ar'),
  en: new Intl.PluralRules('en'),
}

// Walks the dotted path through own properties only, so `errors.constructor.x` is "not found", never a prototype member.
function lookup(
  key: string,
  locale: Locale = getLocale(),
): string | PluralForms | undefined {
  let node: unknown = catalogues[locale]
  for (const part of key.split('.')) {
    if (
      typeof node !== 'object' ||
      node === null ||
      !Object.hasOwn(node, part)
    ) {
      return undefined
    }
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ||
    (typeof node === 'object' && node !== null && 'other' in node)
    ? (node as string | PluralForms)
    : undefined
}

/**
 * The text for `key` in the current language (`getLocale`). `{name}` is replaced from `params` (numbers print with
 * Latin digits); a plural entry picks its form from `params.count` with that language's plural rules (Arabic: 0 zero,
 * 1 one, 2 two, 3–10 few, 11–99 many, 100 other; English: one, other). A `zero` form, when given, always wins for 0.
 */
export function t(key: MessageKey, params: Params = {}): string {
  const locale = getLocale()
  const entry = lookup(key, locale) ?? key
  const count = Number(params.count)
  const template =
    typeof entry === 'string'
      ? entry
      : ((count === 0 ? entry.zero : undefined) ??
        entry[plurals[locale].select(count)] ??
        entry.other)
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder,
  )
}

/** The message for an API error (`module` + `statusCodeKey`), or `errors.generic` when the catalogue has none. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return t('errors.generic')
  }
  const entry = lookup(
    `errors.${error.module ?? ''}.${error.statusCodeKey ?? ''}`,
  )
  return typeof entry === 'string' ? entry : t('errors.generic')
}
