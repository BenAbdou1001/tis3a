// Verifies that guides / AGENTS.md / CLAUDE.md / skills / agents / commands / hooks / MCP config / checkers agree with
// each other and with the repo. Zero dependencies. Run: pnpm check:ai (also in pre-commit and CI).
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const quiet = process.argv.includes('--quiet')
const errors = []
const fail = (file, msg) => errors.push(`${file}: ${msg}`)
const posix = (p) => p.split(sep).join('/')
const read = (p) => readFileSync(join(root, p), 'utf8')
const exists = (p) => existsSync(join(root, p))
const APPS = ['api', 'web', 'mobile']

/**
 * Third-party skills copied verbatim from upstream (pinned in skills-lock.json, listed in guides/general/ai-workflow.md).
 * Upstream text is exempt from the repo-specific checks of sections 1 and 4 (it documents other projects' paths, scripts
 * and package names); it is still checked for mirroring, front matter `name`, pinning and protection.
 * Must match VENDORED_SKILLS in .claude/hooks/protected.mjs.
 */
const VENDORED_SKILLS = [
  'accessibility',
  'api-and-interface-design',
  'drizzle-orm-patterns',
  'eas-app-stores',
  'eas-update',
  'eas-workflows',
  'expo-data-fetching',
  'expo-design-system',
  'expo-dev-client',
  'expo-native-ui',
  'expo-project-structure',
  'expo-router',
  'expo-upgrade',
  'frontend-design',
  'nestjs-best-practices',
  'playwright-best-practices',
  'pnpm',
  'react-native-best-practices',
  'react-native-testing',
  'security-and-hardening',
  'shadcn',
  'supabase-postgres-best-practices',
  'tailwind-design-system',
  'tanstack-form',
  'tanstack-query-best-practices',
  'tanstack-router',
  'tanstack-start',
  'tanstack-table',
  'turborepo',
  'typescript-advanced-types',
  'vercel-composition-patterns',
  'vercel-react-best-practices',
  'vercel-react-native-skills',
  'vitest',
  'web-design-guidelines',
  'zod',
]
const isVendored = (f) => VENDORED_SKILLS.some((s) => new RegExp(`^\\.(claude|opencode)/skills/${s}/`).test(f))

const SKIP = new Set(['node_modules', 'dist', '.git', '.turbo', '.output', '.tanstack', '.expo', 'coverage'])
function walk(dir) {
  if (!exists(dir)) return []
  return readdirSync(join(root, dir)).flatMap((name) => {
    if (SKIP.has(name)) return []
    const rel = posix(join(dir, name))
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel]
  })
}

// 1. links in every AI-facing markdown file resolve; `path` mentions exist; pnpm scripts exist
const docs = [
  ...walk('guides'),
  ...walk('.claude').filter((f) => f.endsWith('.md')),
  ...walk('.opencode').filter((f) => f.endsWith('.md')),
  'AGENTS.md',
  'CLAUDE.md',
  'README.md',
  '.github/copilot-instructions.md',
  '.github/pull_request_template.md',
  ...APPS.flatMap((a) => [`apps/${a}/AGENTS.md`, `apps/${a}/CLAUDE.md`]),
].filter((f) => f.endsWith('.md') && exists(f) && !isVendored(f))

const pkgScripts = new Map()
for (const f of ['package.json', ...APPS.map((a) => `apps/${a}/package.json`), 'packages/contracts/package.json']) {
  if (!exists(f)) continue
  const pkg = JSON.parse(read(f))
  pkgScripts.set(pkg.name, new Set(Object.keys(pkg.scripts ?? {})))
}
const rootScripts = pkgScripts.get('tis3a') ?? new Set()
const PNPM_BUILTINS = new Set([
  'add',
  'install',
  'i',
  'exec',
  'dlx',
  'up',
  'update',
  'remove',
  'rm',
  'run',
  'why',
  'list',
  'ls',
  'approve',
  'approve-builds',
  'audit',
  'outdated',
  'store',
  'prune',
  'rebuild',
  'create',
  'init',
  'config',
  'env',
  'turbo',
  '-r',
  '-s',
  '--filter',
])
const ROOTS = ['apps/', 'packages/', 'guides/', 'docs/', '.claude/', '.opencode/', '.githooks/', '.github/', 'scripts/']

for (const file of docs) {
  const text = read(file)
  const dir = dirname(file)
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = m[1]
    if (/^(https?:|mailto:|#)/.test(target)) continue
    const path = decodeURIComponent(target.split('#')[0])
    if (path && !existsSync(resolve(join(root, dir), path))) fail(file, `broken link "${target}"`)
  }
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const token = m[1].trim()
    if (!ROOTS.some((r) => token.startsWith(r)) || /[*<>{}…$]|\.\.\.| /.test(token)) continue
    const clean = token.replace(/[.,:;]+$/, '').replace(/\/$/, '')
    if (!exists(clean)) fail(file, `references missing path \`${token}\``)
  }
  const code = [...text.matchAll(/```[\s\S]*?```|`[^`\n]+`/g)].map((x) => x[0]).join('\n')
  for (const m of code.matchAll(/pnpm\s+(?:-s\s+)?--filter\s+(\S+)\s+(?:run\s+)?([\w:.-]+)/g)) {
    const scripts = pkgScripts.get(m[1])
    if (!scripts) fail(file, `unknown package "${m[1]}" in "${m[0]}"`)
    else if (!scripts.has(m[2]) && !PNPM_BUILTINS.has(m[2])) fail(file, `script "${m[2]}" does not exist in ${m[1]}`)
  }
  for (const m of code.matchAll(/(?<![\w-])pnpm\s+(?:-s\s+)?(?!--filter)([\w:.-]+)/g)) {
    if (PNPM_BUILTINS.has(m[1]) || /^[-.]/.test(m[1])) continue
    if (!rootScripts.has(m[1])) fail(file, `"pnpm ${m[1]}" is not a root script (use --filter for package scripts)`)
  }
}

// 2. every guide is linked from guides/README.md
{
  const readme = exists('guides/README.md') ? read('guides/README.md') : ''
  if (!readme) fail('guides/README.md', 'missing')
  for (const f of walk('guides').filter((p) => p.endsWith('.md') && p !== 'guides/README.md'))
    if (!readme.includes(`(${f.replace('guides/', '')})`)) fail('guides/README.md', `does not link ${f}`)
}

// 3. CLAUDE.md files are exactly the import of their sibling AGENTS.md; AGENTS.md stay thin indexes
for (const d of ['', ...APPS.map((a) => `apps/${a}/`)]) {
  const f = `${d}CLAUDE.md`
  if (!exists(f)) fail(f, 'missing')
  else if (read(f) !== '# CLAUDE.md\n\n@AGENTS.md\n') fail(f, 'must be exactly "# CLAUDE.md\\n\\n@AGENTS.md\\n"')
  const a = `${d}AGENTS.md`
  if (!exists(a)) {
    fail(a, 'missing')
    continue
  }
  const lines = read(a).split('\n').length
  if (lines > 120) fail(a, `${lines} lines; AGENTS.md is an index, move rules into guides/ and link them`)
  if (!/guides\//.test(read(a))) fail(a, 'must link guides/')
}
for (const a of APPS)
  if (!read('AGENTS.md').includes(`apps/${a}/AGENTS.md`))
    fail('AGENTS.md', `repo map must point to apps/${a}/AGENTS.md`)

// 4. mirrors and front matter
function frontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) return null
  const fields = {}
  let last = null
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/)
    if (kv) {
      last = kv[1]
      fields[last] = kv[2]
    } else if (last && /^\s+\S/.test(line)) {
      // YAML plain/folded continuation line: belongs to the previous key
      fields[last] = `${fields[last]} ${line.trim()}`.trim()
    }
  }
  return { fields, raw: m[1], body: m[2].trim() }
}
const names = (dir, filter) => (exists(dir) ? readdirSync(join(root, dir)).filter(filter).sort() : [])

const claudeSkills = names('.claude/skills', (n) => !n.startsWith('.'))
const openSkills = names('.opencode/skills', (n) => !n.startsWith('.'))
for (const s of claudeSkills) {
  if (!openSkills.includes(s)) {
    fail(`.opencode/skills/${s}`, 'missing mirror of .claude')
    continue
  }
  const a = walk(`.claude/skills/${s}`)
    .map((f) => f.slice(`.claude/skills/${s}/`.length))
    .sort()
  const b = walk(`.opencode/skills/${s}`)
    .map((f) => f.slice(`.opencode/skills/${s}/`.length))
    .sort()
  if (JSON.stringify(a) !== JSON.stringify(b))
    fail(`.claude/skills/${s}`, 'file list differs from the .opencode mirror')
  for (const f of a.filter((x) => b.includes(x)))
    if (read(`.claude/skills/${s}/${f}`) !== read(`.opencode/skills/${s}/${f}`))
      fail(`.claude/skills/${s}/${f}`, 'not byte-identical to the .opencode mirror')
  const fm = exists(`.claude/skills/${s}/SKILL.md`) ? frontMatter(read(`.claude/skills/${s}/SKILL.md`)) : null
  if (!fm) fail(`.claude/skills/${s}/SKILL.md`, 'missing or without front matter')
  else {
    if (fm.fields.name !== s) fail(`.claude/skills/${s}/SKILL.md`, `front matter name must be "${s}"`)
    if (!fm.fields.description) fail(`.claude/skills/${s}/SKILL.md`, 'front matter needs a description')
    else if (!VENDORED_SKILLS.includes(s) && !/\bUse (when|for|at|on|before|only)\b/.test(fm.fields.description))
      fail(`.claude/skills/${s}/SKILL.md`, 'description must say what it is and "Use when ..."')
    // a skill never downloads code when it loads (load-time `!` commands run without asking)
    if (/!`[^`]*(npx |dlx |@latest)/.test(read(`.claude/skills/${s}/SKILL.md`)))
      fail(`.claude/skills/${s}/SKILL.md`, 'load-time command downloads code; use the pinned local CLI')
  }
}
for (const s of openSkills) if (!claudeSkills.includes(s)) fail(`.claude/skills/${s}`, 'missing mirror of .opencode')

for (const kind of ['commands', 'agents']) {
  const a = names(`.claude/${kind}`, (n) => n.endsWith('.md'))
  const b = names(`.opencode/${kind}`, (n) => n.endsWith('.md'))
  for (const f of a) if (!b.includes(f)) fail(`.opencode/${kind}/${f}`, 'missing mirror of .claude')
  for (const f of b) if (!a.includes(f)) fail(`.claude/${kind}/${f}`, 'missing mirror of .opencode')
  for (const f of a.filter((x) => b.includes(x))) {
    if (kind === 'commands') {
      if (read(`.claude/commands/${f}`) !== read(`.opencode/commands/${f}`))
        fail(`.claude/commands/${f}`, 'not byte-identical to the .opencode mirror')
      if (!frontMatter(read(`.claude/commands/${f}`))?.fields.description)
        fail(`.claude/commands/${f}`, 'front matter needs description')
      continue
    }
    const c = frontMatter(read(`.claude/agents/${f}`))
    const o = frontMatter(read(`.opencode/agents/${f}`))
    if (!c || !o) {
      fail(`.claude/agents/${f}`, 'missing front matter')
      continue
    }
    const name = basename(f, '.md')
    if (c.body !== o.body) fail(`.claude/agents/${f}`, 'body differs from the .opencode mirror')
    if (c.fields.name !== name) fail(`.claude/agents/${f}`, `front matter name must be "${name}"`)
    if (!c.fields.description || c.fields.description !== o.fields.description)
      fail(`.claude/agents/${f}`, 'description missing or different from the .opencode mirror')
    if (c.fields.tools !== 'Read, Grep, Glob, Bash')
      fail(`.claude/agents/${f}`, 'agents are read-only: tools: Read, Grep, Glob, Bash')
    if (
      o.fields.mode !== 'subagent' ||
      !/\n\s+write: false/.test(`\n${o.raw}`) ||
      !/\n\s+edit: false/.test(`\n${o.raw}`)
    )
      fail(`.opencode/agents/${f}`, 'needs mode: subagent and tools write: false / edit: false')
  }
}

// 5. every skill / agent / command listed in AGENTS.md exists, and every one that exists is listed
{
  const agents = read('AGENTS.md')
  const listed = (label) => {
    const line = agents.split('\n').find((l) => l.startsWith(`- ${label}:`)) ?? ''
    return [...line.matchAll(/`([\w-]+)`/g)].map((m) => m[1]).sort()
  }
  const actual = {
    Skills: claudeSkills,
    Agents: names('.claude/agents', (n) => n.endsWith('.md')).map((n) => basename(n, '.md')),
    Commands: names('.claude/commands', (n) => n.endsWith('.md')).map((n) => basename(n, '.md')),
  }
  for (const [label, have] of Object.entries(actual)) {
    const want = listed(label)
    for (const n of want)
      if (!have.includes(n)) fail('AGENTS.md', `${label.toLowerCase()} "${n}" is listed but does not exist`)
    for (const n of have)
      if (!want.includes(n))
        fail('AGENTS.md', `${label.toLowerCase()} "${n}" exists but is not listed under "AI tooling"`)
  }
}

// 6. hooks wired in settings.json exist; bash-guard self-test passes
{
  const settings = JSON.parse(read('.claude/settings.json'))
  for (const [event, groups] of Object.entries(settings.hooks ?? {}))
    for (const group of groups)
      for (const hook of group.hooks ?? [])
        for (const arg of hook.args ?? []) {
          const m = String(arg).match(/^\$\{CLAUDE_PROJECT_DIR\}\/(.+)$/)
          if (m && !exists(m[1])) fail('.claude/settings.json', `${event} hook points at missing file ${m[1]}`)
        }
  for (const hook of ['guard.mjs', 'bash-guard.mjs', 'guide-context.mjs', 'arch-check.mjs'])
    if (!JSON.stringify(settings.hooks).includes(`.claude/hooks/${hook}`))
      fail('.claude/settings.json', `does not wire .claude/hooks/${hook}`)
  const test = spawnSync(process.execPath, [join(root, '.claude/hooks/bash-guard.mjs'), '--test', '--quiet'], {
    encoding: 'utf8',
  })
  if (test.status !== 0) fail('.claude/hooks/bash-guard.mjs', `self-test failed:\n${test.stderr || test.stdout}`)
}

// 7. paths.mjs covers the three apps and contracts, and maps only to guides that exist
{
  const { guidesFor, GUIDE_RULES } = await import(pathToFileURL(join(root, '.claude/hooks/paths.mjs')).href)
  const samples = {
    'apps/api/src/main.ts': 'guides/backend/',
    'apps/web/src/router.tsx': 'guides/frontend/',
    'apps/mobile/app/_layout.tsx': 'guides/mobile/',
    'packages/contracts/src/index.ts': 'guides/contracts.md',
  }
  for (const [path, prefix] of Object.entries(samples))
    if (!guidesFor(path).some((g) => g.startsWith(prefix)))
      fail('.claude/hooks/paths.mjs', `${path} is not mapped to ${prefix}`)
  for (const g of new Set(GUIDE_RULES.flatMap(([, gs]) => gs)))
    if (!exists(g)) fail('.claude/hooks/paths.mjs', `maps to missing guide ${g}`)
}

// 8. vendored skills are pinned, protected and mirrored
{
  const protectedText = read('.claude/hooks/protected.mjs')
  const listed = [
    ...(protectedText.match(/export const VENDORED_SKILLS = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/['"]([^'"]+)['"]/g),
  ].map((m) => m[1])
  if (JSON.stringify(listed.sort()) !== JSON.stringify([...VENDORED_SKILLS].sort()))
    fail('.claude/hooks/protected.mjs', 'VENDORED_SKILLS differs from scripts/check-ai-environment.mjs')
  const lock = exists('skills-lock.json') ? (JSON.parse(read('skills-lock.json')).skills ?? {}) : {}
  for (const s of VENDORED_SKILLS) {
    if (!claudeSkills.includes(s)) fail(`.claude/skills/${s}`, 'vendored skill missing')
    if (!lock[s]?.commit) fail('skills-lock.json', `vendored skill ${s} is not pinned to a commit`)
    if (!read('guides/general/ai-workflow.md').includes(`\`${s}\``))
      fail('guides/general/ai-workflow.md', `vendored skill ${s} is not listed with its source`)
  }
  for (const s of Object.keys(lock))
    if (!VENDORED_SKILLS.includes(s)) fail('skills-lock.json', `${s} is pinned but not in VENDORED_SKILLS`)
}

// 9. both AI tools see the same MCP servers
{
  const claude = Object.keys(JSON.parse(read('.mcp.json')).mcpServers ?? {}).sort()
  const open = Object.keys(JSON.parse(read('opencode.json')).mcp ?? {}).sort()
  if (JSON.stringify(claude) !== JSON.stringify(open))
    fail('opencode.json', `MCP servers differ from .mcp.json (${claude} vs ${open})`)
}

// 10. each app has its checker and generator; git hooks and CI exist; each app has an .env.example
for (const f of [
  'apps/api/scripts/check-architecture.mjs',
  'apps/api/scripts/new-module.mjs',
  'apps/web/scripts/check-architecture.mjs',
  'apps/web/scripts/new-feature.mjs',
  'apps/mobile/scripts/check-architecture.mjs',
  'apps/mobile/scripts/new-feature.mjs',
  '.githooks/pre-commit',
  '.githooks/commit-msg',
  '.github/workflows/ci.yml',
  '.github/workflows/mobile-release.yml',
  ...APPS.map((a) => `apps/${a}/.env.example`),
])
  if (!exists(f)) fail(f, 'missing')

if (errors.length) {
  console.error(
    `AI environment check failed (${errors.length}):\n- ${errors.join('\n- ')}\nRules: guides/general/ai-workflow.md`,
  )
  process.exit(1)
}
if (!quiet) console.log('AI environment check passed')
