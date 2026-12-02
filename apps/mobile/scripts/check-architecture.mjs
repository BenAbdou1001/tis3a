// Fails when app/ or src/ breaks the mobile architecture (guides/mobile). Run: pnpm --filter @tis3a/mobile check:arch
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const quiet = process.argv.includes('--quiet')
const errors = []
const fail = (file, msg) => errors.push(`${file}: ${msg}`)

const REQUIRED = [
  'index.ts',
  'types/index.ts',
  'components/index.ts',
  'api/keys.ts',
  'api/service.ts',
  'api/mappers.ts',
  'api/queries.ts',
  'api/mutations.ts',
]
const FORBIDDEN_DEPS = [
  // second state library
  '@reduxjs/toolkit',
  'redux',
  'react-redux',
  'mobx',
  'mobx-react',
  'jotai',
  'recoil',
  'valtio',
  'swr',
  'react-query',
  // second UI kit / styling system
  'react-native-paper',
  'native-base',
  '@gluestack-ui/themed',
  'tamagui',
  '@ui-kitten/components',
  'react-native-elements',
  '@rneui/themed',
  'styled-components',
  '@emotion/native',
  'react-native-unistyles',
  // second HTTP client / validator
  'ky',
  'got',
  'node-fetch',
  'apisauce',
  'yup',
  'valibot',
  'joi',
  // navigation is Expo Router only
  '@react-navigation/stack',
  '@react-navigation/native-stack',
  '@react-navigation/bottom-tabs',
  '@react-navigation/drawer',
  'react-native-navigation',
  'moment',
]
// Keys that must never be compiled into the public bundle.
const SECRET_ENV = /(SECRET|PASSWORD|PRIVATE|API_KEY|TOKEN)/

const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((name) => {
        if (name === 'node_modules' || name.startsWith('.')) return []
        const p = join(dir, name)
        return statSync(p).isDirectory() ? walk(p) : [p]
      })
    : []
const posix = (p) => p.split(sep).join('/')
const files = [...walk(join(root, 'app')), ...walk(join(root, 'src'))].filter(
  (f) => /\.(ts|tsx)$/.test(f),
)
const IMPORT_RE =
  /(?:import|export)\s[^'";]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g

for (const file of files) {
  const rel = posix(relative(root, file)) // app/... or src/...
  const inSrc = rel.startsWith('src/') ? rel.slice(4) : null
  const owner = inSrc?.match(/^features\/([^/]+)\//)?.[1]
  const isScreen = rel.startsWith('app/')
  const text = readFileSync(file, 'utf8')

  for (const m of text.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2] ?? m[3] ?? m[4]
    let target = null
    if (spec.startsWith('@/')) target = spec.slice(2)
    else if (spec.startsWith('.')) {
      const abs = posix(
        relative(join(root, 'src'), resolve(dirname(file), spec)),
      )
      target = abs.startsWith('..') ? null : abs
    }
    target = target?.replace(/\.(ts|tsx)$/, '') ?? null

    if (spec === 'axios' && inSrc !== 'shared/lib/api-client.ts')
      fail(
        rel,
        'imports axios; use apiClient from @/shared/lib/api-client (configured once)',
      )
    if (spec.startsWith('@react-navigation/'))
      fail(
        rel,
        `imports ${spec}; Expo Router wraps React Navigation, import from expo-router`,
      )
    if (
      spec === '@react-native-async-storage/async-storage' &&
      !rel.startsWith('src/integrations/')
    )
      fail(
        rel,
        'AsyncStorage only backs the query persister (src/integrations); tokens go through shared/lib/secure-store.ts',
      )
    if (spec === 'expo-secure-store' && inSrc !== 'shared/lib/secure-store.ts')
      fail(
        rel,
        'expo-secure-store is wrapped by src/shared/lib/secure-store.ts only',
      )

    if (!target) continue
    const targetFeature = target.match(/^features\/([^/]+)(\/.*)?$/)
    if (targetFeature) {
      const [, name, deep] = targetFeature
      if (owner && name !== owner)
        fail(
          rel,
          `imports feature "${name}"; features are self-contained, move shared code to src/shared`,
        )
      if (inSrc?.startsWith('shared/'))
        fail(rel, `shared/ must not import from features/ ("${spec}")`)
      if (isScreen && deep)
        fail(
          rel,
          `screens import a feature through its barrel only: @/features/${name}`,
        )
    }
    if (
      target === 'shared/lib/api-client' &&
      !/^features\/[^/]+\/api\/service\.ts$/.test(inSrc ?? '')
    )
      fail(
        rel,
        'apiClient may only be used in features/<feature>/api/service.ts',
      )
  }

  if (inSrc !== 'shared/lib/api-client.ts' && /\bfetch\(/.test(text))
    fail(rel, 'raw fetch(); go through apiClient in a service.ts')
  if (/\bAsyncStorage\b/.test(text) && /token/i.test(text))
    fail(
      rel,
      'a token near AsyncStorage; tokens are stored only via shared/lib/secure-store.ts',
    )
  if (/\blocalStorage\b/.test(text))
    fail(rel, 'no localStorage in React Native code')

  // thin screens: no data fetching or client creation in app/
  if (
    isScreen &&
    /\b(useQuery|useMutation|useInfiniteQuery|apiClient|create\()\b/.test(text)
  )
    fail(
      rel,
      'screens stay thin: data access lives in a feature (queries/mutations) and comes through its barrel',
    )

  // naming
  const name = rel.split('/').at(-1)
  if (
    inSrc &&
    !inSrc.startsWith('shared/components/ui/') &&
    !inSrc.startsWith('integrations/')
  ) {
    const inComponents = /(^|\/)components\//.test(inSrc)
    if (
      inComponents &&
      name !== 'index.ts' &&
      !/^[A-Z][A-Za-z0-9]*\.tsx$/.test(name)
    )
      fail(rel, 'components are PascalCase.tsx (plus index.ts)')
    if (
      !inComponents &&
      !/^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z]+)?\.tsx?$/.test(name)
    )
      fail(rel, 'non-component files are kebab-case')
    if (/(^|\/)hooks\//.test(inSrc) && !name.startsWith('use-'))
      fail(rel, 'hook files start with use-')
    if (/(^|\/)stores\//.test(inSrc) && !name.endsWith('-store.ts'))
      fail(rel, 'store files end with -store.ts')
  }
  // colours come from tokens (global.css / shared/styles/tokens.ts), never literals in components
  if (file.endsWith('.tsx') && !rel.startsWith('src/shared/components/ui/')) {
    if (
      /['"`\s\[]#[0-9a-fA-F]{3,8}\b/.test(text) ||
      /\b(rgb|rgba|hsl|hsla)\(/.test(text)
    )
      fail(rel, 'colour literal; use token classes or useBrandColors()')
  }
}

// mappers and the api client are tested
for (const file of files) {
  const rel = posix(relative(join(root, 'src'), file))
  if (
    /^features\/[^/]+\/api\/mappers\.ts$/.test(rel) ||
    rel === 'shared/lib/api-client.ts'
  ) {
    const test = join(root, 'tests', rel.replace(/\.ts$/, '.test.ts'))
    if (!existsSync(test))
      fail(
        `src/${rel}`,
        `missing tests/${posix(relative(join(root, 'tests'), test))}`,
      )
  }
}

// features: required files
const featuresDir = join(root, 'src/features')
for (const name of existsSync(featuresDir) ? readdirSync(featuresDir) : []) {
  if (name.startsWith('.')) continue
  if (!statSync(join(featuresDir, name)).isDirectory()) {
    fail(
      `src/features/${name}`,
      'loose file in features/; every feature is a folder',
    )
    continue
  }
  for (const req of REQUIRED)
    if (!existsSync(join(featuresDir, name, req)))
      fail(`src/features/${name}`, `missing ${req}`)
}

// stack
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }))
  if (FORBIDDEN_DEPS.includes(dep))
    fail(
      'package.json',
      `"${dep}" is outside the chosen stack (see guides/mobile/architecture.md)`,
    )

// EXPO_PUBLIC_* is public: no secret-looking names, no non-public keys in the mobile env
const example = existsSync(join(root, '.env.example'))
  ? readFileSync(join(root, '.env.example'), 'utf8')
  : ''
for (const [, key] of example.matchAll(/^([A-Z0-9_]+)=/gm)) {
  if (!key.startsWith('EXPO_PUBLIC_'))
    fail('.env.example', `${key}: the mobile env holds EXPO_PUBLIC_* only`)
  else if (SECRET_ENV.test(key))
    fail(
      '.env.example',
      `${key} looks secret; EXPO_PUBLIC_* values ship in the bundle`,
    )
}
for (const file of files) {
  for (const m of readFileSync(file, 'utf8').matchAll(/process\.env\.(\w+)/g))
    if (!m[1].startsWith('EXPO_PUBLIC_'))
      fail(
        posix(relative(root, file)),
        `process.env.${m[1]}: only EXPO_PUBLIC_* reaches the app`,
      )
}

if (errors.length) {
  console.error(
    `Mobile architecture check failed (${errors.length}):\n- ${errors.join('\n- ')}\nRules: guides/mobile/`,
  )
  process.exit(1)
}
if (!quiet) console.log('Mobile architecture check passed')
