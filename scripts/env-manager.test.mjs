// Run: node --test scripts/env-manager.test.mjs
// Works on a copy of the script in a temporary folder (it finds env files from its own location), never on real files.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, test } from 'node:test'
import { parseEnv } from 'node:util'

const SOURCE = join(import.meta.dirname, 'env-manager.sh')
const PEM = '-----BEGIN KEY-----\nCANARYpem=\nCANARYlooksLike=aKey\n-----END KEY-----'
const FIXTURE = `# CANARY comment
PLAIN=CANARYplain # note

export EXPORTED = "CANARY double # not a comment"
SINGLE='CANARY $single'
EMPTY=
PEM="${PEM}"
LAST=CANARYlast`

let root
let file
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'env-manager-'))
  for (const dir of ['scripts', 'apps/api', 'apps/web', 'apps/mobile']) mkdirSync(join(root, dir), { recursive: true })
  copyFileSync(SOURCE, join(root, 'scripts/env-manager.sh'))
  chmodSync(join(root, 'scripts/env-manager.sh'), 0o755)
  file = join(root, 'apps/api/.env')
  writeFileSync(file, FIXTURE, { mode: 0o640 })
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

const content = () => readFileSync(file, 'utf8')

/** Runs the script and fails if any output holds a stored value or a value passed in. */
function run(...args) {
  const r = spawnSync(join(root, 'scripts/env-manager.sh'), args, { encoding: 'utf8', cwd: tmpdir() })
  assert.doesNotMatch(r.stdout + r.stderr, /CANARY/)
  assert.ok(!existsSync(`${file}.tmp`), 'temporary file left behind')
  return { code: r.status, out: r.stdout.trim(), err: r.stderr.trim() }
}

function ok(...args) {
  const r = run(...args)
  assert.equal(r.code, 0, r.err)
  return r.out
}

function refused(...args) {
  const before = readFileSync(file)
  const r = run(...args)
  assert.equal(r.code, 1)
  assert.deepEqual(readFileSync(file), before)
  return r.err
}

test('set updates only the value, keeping the comment, the other lines and the mode', () => {
  chmodSync(file, 0o640)
  assert.equal(ok('set', 'PLAIN', 'CANARYnew'), 'PLAIN updated (api)')
  assert.equal(content(), FIXTURE.replace('CANARYplain', 'CANARYnew'))
  ok('set', 'EXPORTED', 'CANARY x')
  ok('set', 'PEM', 'CANARYone')
  ok('set', 'EMPTY', 'CANARYfull')
  assert.deepEqual(
    { ...parseEnv(content()) },
    { ...parseEnv(FIXTURE), PLAIN: 'CANARYnew', EXPORTED: 'CANARY x', PEM: 'CANARYone', EMPTY: 'CANARYfull' },
  )
  assert.equal(statSync(file).mode & 0o777, 0o640)
})

test('set adds a key after a last line without a newline', () => {
  assert.equal(ok('set', 'ADDED', 'CANARYadded'), 'ADDED added (api)')
  assert.equal(content(), `${FIXTURE}\nADDED=CANARYadded\n`)
})

test('remove deletes every occurrence, including a multi-line value, and nothing else', () => {
  assert.equal(ok('remove', 'PEM'), 'PEM removed (api)')
  assert.equal(content(), FIXTURE.replace(`PEM="${PEM}"\n`, ''))
  writeFileSync(file, 'A=CANARY1\nB=CANARY2\nA=CANARY3\n')
  ok('remove', 'A')
  assert.equal(content(), 'B=CANARY2\n')
  assert.equal(ok('remove', 'A'), 'A was not set (api)')
})

test('exists and list-keys give names only, never lines of a multi-line value', () => {
  assert.equal(ok('exists', 'PLAIN'), 'true')
  assert.equal(ok('exists', 'PLAI'), 'false')
  assert.equal(ok('list-keys'), 'PLAIN\nEXPORTED\nSINGLE\nEMPTY\nPEM\nLAST')
  assert.equal(content(), FIXTURE)
})

test('special characters survive a round trip', () => {
  const values = [
    '',
    ' CANARY spaces ',
    'CANARY#hash',
    "CANARY it's",
    'CANARY "double"',
    `CANARY 'both' "quotes"`,
    "CANARY `tick` 'single'",
    'CANARY $HOME $(id) `id` ; rm | &',
    'CANARY \\n literal \\t',
    'CANARY\nX=two lines',
    'CANARY=a=b==',
    'CANARY تسعة 🌙',
    '--app',
    '$& $1 $$ CANARY',
  ]
  for (const value of values) {
    ok('set', 'PLAIN', value)
    assert.equal(parseEnv(content()).PLAIN, value)
    assert.equal(parseEnv(content()).LAST, 'CANARYlast')
  }
})

test('CRLF files stay CRLF', () => {
  writeFileSync(file, 'A=CANARY1\r\n# c\r\nB=CANARY2\r\n')
  ok('set', 'A', 'CANARYx')
  ok('set', 'C', 'CANARYy')
  ok('remove', 'B')
  assert.equal(content(), 'A=CANARYx\r\n# c\r\nC=CANARYy\r\n')
})

test('bad input is refused without changing the file or repeating the input', () => {
  for (const key of ['', '1CANARY', 'CANARY-X', 'CANARY X', 'CANARY=1', 'CANARY\nX', '../CANARY', '--app'])
    assert.match(refused('set', key, 'CANARYv'), /invalid variable name/)
  for (const value of ['CANARY\r', 'CANARY \\', `CANARY ' " \``]) refused('set', 'PLAIN', value)
  for (const args of [
    [],
    ['CANARY'],
    ['toString'],
    ['set', 'PLAIN'],
    ['set', 'PLAIN', 'CANARY', 'b'],
    ['list-keys', 'x'],
  ])
    assert.match(refused(...args), /usage/)
  for (const app of ['../../CANARY', '/etc/CANARY', 'constructor', ''])
    assert.match(refused('list-keys', '--app', app), /unknown app/)
})

test('a file it cannot parse is refused by every command and left as it was', () => {
  for (const bad of ['A=1\nCANARY stray\n', 'A="CANARY open\nB=1\n', "A='x'CANARY\n", 'A: CANARY\n']) {
    writeFileSync(file, bad)
    for (const args of [['set', 'B', 'CANARY'], ['remove', 'A'], ['exists', 'A'], ['list-keys']])
      assert.match(refused(...args), /cannot parse line \d+/)
  }
  writeFileSync(file, Buffer.from([0x41, 0x3d, 0xff, 0x0a]))
  assert.match(refused('set', 'B', 'x'), /UTF-8/)
})

test('a symlink is refused and a held lock blocks writing', () => {
  symlinkSync(file, join(root, 'apps/web/.env'))
  assert.match(refused('list-keys', '--app', 'web'), /regular file/)
  assert.match(refused('set', 'A', 'CANARY', '--app', 'web'), /regular file/)
  writeFileSync(join(root, 'apps/mobile/.env.tmp'), '')
  assert.match(refused('set', 'A', 'CANARY', '--app', 'mobile'), /another run is active/)
  assert.deepEqual(readdirSync(join(root, 'apps/mobile')), ['.env.tmp'])
})

test('a missing file reads as empty; set creates it private and escapes $ where the loader expands it', () => {
  const web = join(root, 'apps/web')
  assert.equal(ok('list-keys', '--app', 'web'), '')
  assert.equal(ok('exists', 'A', '--app', 'web'), 'false')
  ok('remove', 'A', '--app', 'web')
  assert.deepEqual(readdirSync(web), [])
  ok('set', 'A', 'CANARY$x', '--app', 'web')
  assert.equal(readFileSync(join(web, '.env'), 'utf8'), "A='CANARY\\$x'\n")
  assert.equal(statSync(join(web, '.env')).mode & 0o777, 0o600)
  assert.equal(content(), FIXTURE)
})
