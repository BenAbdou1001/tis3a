import { ar } from './ar'
import type { PluralForms } from './ar'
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

const plurals = new Intl.PluralRules('ar')

// Walks the dotted path through own properties only, so `errors.constructor.x` is "not found", never a prototype member.
function lookup(key: string): string | PluralForms | undefined {
  let node: unknown = ar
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
 * The Arabic text for `key`. `{name}` is replaced from `params` (numbers print with Latin digits); a plural entry
 * picks its form from `params.count` with the Arabic plural rules (0 zero, 1 one, 2 two, 3–10 few, 11–99 many, 100 other).
 */
export function t(key: MessageKey, params: Params = {}): string {
  const entry = lookup(key) ?? key
  const template =
    typeof entry === 'string'
      ? entry
      : (entry[plurals.select(Number(params.count))] ?? entry.other)
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder,
  )
}

/** The message for an API error (`module` + `statusCodeKey`), or `errors.generic` when the catalogue has none. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return ar.errors.generic
  }
  const entry = lookup(
    `errors.${error.module ?? ''}.${error.statusCodeKey ?? ''}`,
  )
  return typeof entry === 'string' ? entry : ar.errors.generic
}
