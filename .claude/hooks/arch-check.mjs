// PostToolUse (Edit/Write): format the edited file with Prettier, lint it with oxlint, run that app's architecture
// checker (and the AI-environment checker for guide/AI files). Violations go back to the model.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { repoPath } from './paths.mjs'

const input = JSON.parse(readFileSync(0, 'utf8'))
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const raw = input.tool_input?.file_path
if (!raw) process.exit(0)
const rel = repoPath(projectDir, raw)
const run = (cmd, args, cwd = projectDir) => spawnSync(cmd, args, { cwd, encoding: 'utf8' })

const failures = []
const app = /^apps\/(api|web|mobile)\//.exec(rel)?.[1]
const appDir = app ? join(projectDir, 'apps', app) : null
const inApp = app ? rel.slice(`apps/${app}/`.length) : null
const bin = (dir, name) => join(dir, 'node_modules/.bin', name)

if (app && existsSync(join(projectDir, rel))) {
  if (/\.(ts|tsx|js|mjs|json|css|md)$/.test(rel) && existsSync(bin(appDir, 'prettier'))) {
    const r = run(bin(appDir, 'prettier'), ['--write', '--log-level', 'warn', inApp], appDir)
    if (r.status !== 0) failures.push(`Prettier could not format ${rel}:\n${r.stderr || r.stdout}`)
  }
  if (/\.(ts|tsx)$/.test(rel) && existsSync(bin(appDir, 'oxlint'))) {
    const r = run(bin(appDir, 'oxlint'), ['--type-aware', '--deny-warnings', inApp], appDir)
    if (r.status !== 0) failures.push(`oxlint on ${rel}:\n${r.stdout || r.stderr}`)
  }
  const checker = join(appDir, 'scripts/check-architecture.mjs')
  if (existsSync(checker)) {
    const r = run('node', [checker, '--quiet'], appDir)
    if (r.status !== 0) failures.push(r.stderr || r.stdout)
  }
}
if (/^(guides|\.claude|\.opencode)\/|(^|\/)(AGENTS|CLAUDE)\.md$|\.env\.example$|^packages\/contracts\//.test(rel)) {
  const r = run('node', [join(projectDir, 'scripts/check-ai-environment.mjs'), '--quiet'])
  if (r.status !== 0) failures.push(r.stderr || r.stdout)
}
if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(2)
}
