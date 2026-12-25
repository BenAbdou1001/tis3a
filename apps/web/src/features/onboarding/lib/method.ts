import type { CalcMethod } from '@tis3a/contracts'

/** Countries with a method of their own, or whose mosques follow a neighbour's (adhan's METHODS.md). */
const COUNTRIES: Partial<Record<CalcMethod, readonly string[]>> = {
  algeria: ['DZ'],
  egyptian: ['EG', 'SD', 'SY', 'LB'],
  umm_al_qura: ['SA', 'YE'],
  dubai: ['AE'],
  kuwait: ['KW'],
  qatar: ['QA'],
  turkey: ['TR'],
  tehran: ['IR'],
  karachi: ['PK', 'IN', 'BD', 'AF'],
  singapore: ['SG', 'MY', 'ID', 'BN'],
  isna: ['US', 'CA'],
  moonsighting: ['GB'],
}

const METHOD_OF = new Map(
  Object.entries(COUNTRIES).flatMap(([method, codes]) =>
    codes.map((code) => [code, method as CalcMethod] as const),
  ),
)

/** The method a new user starts with, from the country of their city; the Muslim World League anywhere else. */
export const methodOf = (countryCode: string): CalcMethod =>
  METHOD_OF.get(countryCode) ?? 'mwl'
