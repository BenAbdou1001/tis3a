#!/bin/sh
# Changes keys in an app's env file without ever showing a value: for AI sessions, which may not read or edit those files.
# Usage: scripts/env-manager.sh set KEY VALUE | remove KEY | exists KEY | list-keys   [--app api|web|mobile, default api]
# Rules: guides/backend/security.md. Tests: node --test scripts/env-manager.test.mjs
set -eu
unset NODE_OPTIONS
cd "$(dirname "$0")/.."
exec node - "$@" <<'JS'
const fs = require('node:fs')
const { parseEnv } = require('node:util')

const USAGE = 'usage: env-manager.sh set KEY VALUE | remove KEY | exists KEY | list-keys  [--app api|web|mobile]'
const FILES = { api: 'apps/api/.env', web: 'apps/web/.env', mobile: 'apps/mobile/.env' }
const ARITY = { set: 2, remove: 1, exists: 1, 'list-keys': 0 }

/** The only errors whose message is printed. Messages never contain arguments or file content. */
class Refusal extends Error {}
const refuse = (message) => {
  throw new Refusal(message)
}

const BLANK = /[ \t]*(?:#.*)?(?:\r?\n|$)/y
const ENTRY =
  /([ \t]*(?:export[ \t]+)?([A-Za-z_]\w*)[ \t]*=[ \t]*)('(?:\\'|[^'])*'|"(?:\\"|[^"])*"|`(?:\\`|[^`])*`|(?!['"`])[^#\r\n]*?)[ \t]*(?:#.*)?(?:\r?\n|$)/y

/** Entries with their offsets. One line it does not understand refuses the file: guessing could print or lose a secret. */
function parse(text) {
  const entries = []
  let pos = 0
  while (pos < text.length) {
    BLANK.lastIndex = ENTRY.lastIndex = pos
    const blank = BLANK.exec(text)
    const entry = blank ? null : ENTRY.exec(text)
    if (!blank && !entry) refuse(`cannot parse line ${text.slice(0, pos).split('\n').length}; nothing was changed`)
    const end = pos + (blank ?? entry)[0].length
    if (entry) {
      const valueStart = pos + entry[1].length
      entries.push({ key: entry[2], start: pos, valueStart, valueEnd: valueStart + entry[3].length, end })
    }
    pos = end
  }
  return entries
}

function read(file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false })
  if (!stat) return { text: '', mode: 0o600 }
  if (!stat.isFile()) refuse('the env file is not a regular file')
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(fs.readFileSync(file))
    return { text, mode: stat.mode & 0o777 }
  } catch (error) {
    if (error.code === 'ERR_ENCODING_INVALID_ENCODED_DATA') refuse('the env file is not valid UTF-8')
    throw error
  }
}

/** dotenv has no escape for its own quotes, so pick a quote the value does not contain. */
function quote(value) {
  if (/^[\w./:@%+,=~-]*$/.test(value)) return value
  if (/[\0\r]/.test(value) || value.endsWith('\\')) refuse('the value has a NUL, a carriage return or a final backslash')
  if (!value.includes("'")) return `'${value}'`
  if (!value.includes('`')) return `\`${value}\``
  if (!value.includes('"') && !value.includes('\\')) return `"${value}"`
  return refuse('the value mixes quote characters that an env file cannot hold')
}

function change(text, key, value) {
  const matches = parse(text).filter((e) => e.key === key)
  if (value === undefined) return matches.reduceRight((out, e) => out.slice(0, e.start) + out.slice(e.end), text)
  const last = matches.at(-1) // the last duplicate is the one loaders use
  if (last) return text.slice(0, last.valueStart) + quote(value) + text.slice(last.valueEnd)
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  return `${text}${text && !text.endsWith('\n') ? eol : ''}${key}=${quote(value)}${eol}`
}

/** Second opinion from Node's own parser: the key has the new value and every other variable is as before. */
function verify(before, after, key, value) {
  const was = parseEnv(before)
  const is = parseEnv(after)
  const others = [...new Set([...Object.keys(was), ...Object.keys(is)])].filter((k) => k !== key)
  if (is[key] !== value || others.some((k) => was[k] !== is[k]))
    refuse('the result failed verification; nothing was changed')
}

function write(file, key, value) {
  // the temporary file is also the lock: opened before reading, so parallel runs cannot lose an update
  const temp = `${file}.tmp`
  let fd
  try {
    fd = fs.openSync(temp, 'wx', 0o600)
  } catch (error) {
    if (error.code === 'EEXIST') refuse(`${temp} exists: another run is active (retry), or one crashed (delete the file)`)
    throw error
  }
  try {
    const { text, mode } = read(file)
    const existed = parse(text).some((e) => e.key === key)
    const next = change(text, key, value)
    verify(text, next, key, value)
    if (next !== text) {
      fs.writeFileSync(fd, next)
      fs.fchmodSync(fd, mode)
      fs.fsyncSync(fd)
      fs.renameSync(temp, file)
    } else fs.unlinkSync(temp)
    return existed
  } catch (error) {
    fs.rmSync(temp, { force: true })
    throw error
  } finally {
    fs.closeSync(fd)
  }
}

function main([command, ...args]) {
  const arity = Object.hasOwn(ARITY, command ?? '') ? ARITY[command] : refuse(USAGE)
  if (args.length !== arity && !(args.length === arity + 2 && args[arity] === '--app')) refuse(USAGE)
  const app = args[arity + 1] ?? 'api'
  if (!Object.hasOwn(FILES, app)) refuse('unknown app: use api, web or mobile')
  const file = FILES[app]
  if (command === 'list-keys') return [...new Set(parse(read(file).text).map((e) => e.key))].join('\n')

  const key = args[0]
  if (!/^[A-Za-z_]\w*$/.test(key)) refuse('invalid variable name: use letters, digits and _, not starting with a digit')
  if (command === 'exists') return String(parse(read(file).text).some((e) => e.key === key))
  if (command === 'remove') return write(file, key) ? `${key} removed (${app})` : `${key} was not set (${app})`

  let value = args[1]
  if (app !== 'api') {
    // Vite and Expo expand $VAR in env files; the API does not
    if (value.includes('\\$')) refuse('a backslash before $ cannot be stored for this app')
    value = value.replaceAll('$', '\\$')
  }
  return `${key} ${write(file, key, value) ? 'updated' : 'added'} (${app})`
}

try {
  const output = main(process.argv.slice(2))
  if (output) console.log(output)
} catch (error) {
  // other errors are reduced to their code: a message or stack could carry a value
  console.error(`env-manager: ${error instanceof Refusal ? error.message : `failed (${error.code ?? 'unexpected error'})`}`)
  process.exitCode = 1
}
JS
