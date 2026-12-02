// Path helpers shared by the hooks.
// 1. repoPath: compare what the filesystem will really touch. realpath resolves symlinks and, on case-insensitive disks
//    (macOS), the on-disk case, so `.CLAUDE/x` or a link to `.githooks/` cannot dodge a protected-path pattern.
// 2. GUIDE_RULES / guidesFor: which guides govern a path (used by guide-context.mjs, checked by check-ai-environment.mjs).
import { existsSync, realpathSync } from 'node:fs'
import { basename, dirname, relative, resolve } from 'node:path'

const real = (p) => {
  if (existsSync(p)) return realpathSync.native(p)
  const parent = dirname(p)
  return parent === p ? p : resolve(real(parent), basename(p))
}

/** Repo-relative posix path of `file` as the filesystem resolves it; an absolute path when it leaves the repo. */
export function repoPath(projectDir, file) {
  const root = real(resolve(projectDir))
  const target = real(resolve(projectDir, file.replace(/^~(?=\/)/, process.env.HOME ?? '~')))
  const rel = relative(root, target).split('\\').join('/')
  return rel.startsWith('..') ? target : rel
}

const b = 'guides/backend/'
const f = 'guides/frontend/'
const m = 'guides/mobile/'

/** First match wins: specific folders first, then the per-app catch-all. [pattern, guides] */
export const GUIDE_RULES = [
  [/^apps\/api\/src\/modules\/(auth|users)\//, [`${b}auth.md`, `${b}architecture.md`]],
  [/^apps\/api\/src\/common\/token\//, [`${b}auth.md`, `${b}security.md`]],
  [/^apps\/api\/src\/modules\/[^/]+\/repositories\//, [`${b}repository-pattern.md`, `${b}database-drizzle.md`]],
  [/^apps\/api\/src\/modules\/[^/]+\/tables\//, [`${b}database-drizzle.md`, `${b}data-model.md`]],
  [/^apps\/api\/(drizzle\/|drizzle\.config)/, [`${b}database-drizzle.md`]],
  [/^apps\/api\/src\/.*\/dtos\//, [`${b}dto-validation.md`]],
  [/^apps\/api\/src\/.*(exceptions\/|status-code\.enum)/, [`${b}exceptions-status-codes.md`]],
  [/^apps\/api\/src\/(.*\.module\.ts|router\/)/, [`${b}nest-wiring.md`, `${b}architecture.md`]],
  [/^apps\/api\/src\/.*(controllers\/|services\/)/, [`${b}http-routing.md`, `${b}api-endpoints.md`]],
  [/^apps\/api\/src\/(configs\/|app\/dtos\/app\.env)/, [`${b}config-env.md`]],
  [/^apps\/api\/(test|test-int)\//, [`${b}testing.md`]],
  [/^apps\/api\//, [`${b}architecture.md`, `${b}naming.md`, `${b}code-style.md`]],
  [/^packages\/contracts\//, ['guides/contracts.md']],
  [/^apps\/web\/src\/features\/auth\//, [`${f}feature-modules.md`, `${b}auth.md`]],
  [/^apps\/web\/src\/features\/[^/]+\/api\//, [`${f}data-layer.md`, `${f}typescript.md`]],
  [/^apps\/web\/src\/(features\/[^/]+\/stores\/|shared\/stores\/)/, [`${f}state-management.md`]],
  [/^apps\/web\/src\/features\/[^/]+\/components\/.*Form/, [`${f}forms-and-tables.md`, `${f}react.md`]],
  [/^apps\/web\/src\/features\/[^/]+\/(components|hooks)\//, [`${f}react.md`, `${f}ui-brand.md`]],
  [/^apps\/web\/src\/features\//, [`${f}feature-modules.md`, `${f}typescript.md`]],
  [/^apps\/web\/src\/routes\//, [`${f}routing.md`, `${f}tanstack-skills.md`]],
  [/^apps\/web\/src\/shared\/i18n\//, [`${f}i18n-rtl.md`]],
  [/^apps\/web\/src\/shared\/(components|styles)\//, [`${f}ui-brand.md`, `${f}security-a11y-performance.md`]],
  [/^apps\/web\/src\/shared\/lib\/api-client/, [`${f}data-layer.md`]],
  [/^apps\/web\/(tests|e2e)\//, [`${f}testing.md`]],
  [/^apps\/web\//, [`${f}architecture.md`, `${f}naming-and-style.md`]],
  [/^apps\/mobile\/app\//, [`${m}navigation.md`, `${m}architecture.md`]],
  [/^apps\/mobile\/src\/shared\/lib\/(auth|secure-store|api-client)/, [`${m}auth-and-storage.md`, `${m}data-layer.md`]],
  [/^apps\/mobile\/src\/features\/[^/]+\/api\//, [`${m}data-layer.md`, `${f}typescript.md`]],
  [/^apps\/mobile\/src\/(features\/[^/]+\/stores\/|shared\/stores\/)/, [`${m}state-management.md`]],
  [/^apps\/mobile\/src\/features\/[^/]+\/components\/.*Form/, [`${m}forms.md`, `${m}react-native.md`]],
  [/^apps\/mobile\/src\/features\/[^/]+\/(components|hooks)\//, [`${m}react-native.md`, `${m}ui.md`]],
  [/^apps\/mobile\/src\/features\//, [`${m}feature-modules.md`, `${m}architecture.md`]],
  [/^apps\/mobile\/src\/shared\/i18n\//, [`${f}i18n-rtl.md`]],
  [/^apps\/mobile\/src\/shared\/(components|styles)\/|^apps\/mobile\/(global\.css|tailwind)/, [`${m}ui.md`]],
  [/^apps\/mobile\/src\/integrations\//, [`${m}offline.md`, `${m}data-layer.md`]],
  [/^apps\/mobile\/(tests|e2e)\//, [`${m}testing.md`]],
  [/^apps\/mobile\/(eas\.json|app\.config\.ts)/, [`${m}release.md`]],
  [/^apps\/mobile\//, [`${m}architecture.md`]],
  [
    /^(guides\/|AGENTS\.md|CLAUDE\.md|apps\/[^/]+\/(AGENTS|CLAUDE)\.md|\.claude\/|\.opencode\/)/,
    ['guides/general/ai-workflow.md'],
  ],
]

/** Guides governing a repo-relative path, or [] when none. */
export const guidesFor = (rel) => GUIDE_RULES.find(([p]) => p.test(rel))?.[1] ?? []
