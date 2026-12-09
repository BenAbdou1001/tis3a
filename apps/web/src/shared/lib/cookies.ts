// shortcut: reads only the first `name=value` of a cookie string and ignores attributes (Max-Age, Path); fine while
// the API's refresh only sets cookies, upgrade if it ever clears one.
function parse(pairs: Iterable<string>): Map<string, string> {
  const jar = new Map<string, string>()
  for (const pair of pairs) {
    const at = pair.indexOf('=')
    if (at > 0) {
      jar.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim())
    }
  }
  return jar
}

/** The value of cookie `name` in a `Cookie` header or `document.cookie` string. */
export function readCookie(header: string | undefined, name: string) {
  return parse((header ?? '').split(';')).get(name)
}

/** A `Cookie` header with the `Set-Cookie` values applied on top: what the browser would send after them. */
export function mergeCookies(
  header: string | undefined,
  setCookies: readonly string[],
): string {
  const jar = parse((header ?? '').split(';'))
  for (const [name, value] of parse(
    setCookies.map((cookie) => cookie.split(';')[0] ?? ''),
  )) {
    jar.set(name, value)
  }
  return [...jar].map(([name, value]) => `${name}=${value}`).join('; ')
}
