// Scaffolds src/features/<name> with the mandatory structure. Run: pnpm --filter @tis3a/mobile new:feature <kebab-name>
// Rules: guides/mobile/feature-modules.md
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const name = process.argv[2]
if (!name || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
  console.error(
    'Usage: pnpm --filter @tis3a/mobile new:feature <kebab-case-name>',
  )
  process.exit(1)
}
const pascal = name.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())
const camel = pascal[0].toLowerCase() + pascal.slice(1)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dir = join(root, 'src', 'features', name)
if (existsSync(dir)) {
  console.error(`features/${name} already exists`)
  process.exit(1)
}

const files = {
  'types/index.ts': `export interface ${pascal} {\n  id: string\n}\n`,
  'api/keys.ts': `export const ${camel}Keys = {\n  all: ['${name}'] as const,\n  lists: () => [...${camel}Keys.all, 'list'] as const,\n  details: () => [...${camel}Keys.all, 'detail'] as const,\n  detail: (id: string) => [...${camel}Keys.details(), id] as const,\n}\n`,
  'api/service.ts': `import { apiClient } from '@/shared/lib/api-client'\nimport type { PaginatedResponse } from '@/shared/types'\nimport type { ${pascal} } from '../types'\n\n// TODO: replace ${pascal} with a wire type from @tis3a/contracts once the endpoint exists.\nexport const ${camel}Service = {\n  list: () => apiClient.get<PaginatedResponse<${pascal}>>('/${name}').then((res) => res.data),\n}\n`,
  'api/mappers.ts': `import type { ${pascal} } from '../types'\n\n// Wire type -> UI type. Identity until the wire shape differs.\nexport const to${pascal} = (wire: ${pascal}): ${pascal} => wire\n`,
  'api/queries.ts': `import { queryOptions, useQuery } from '@tanstack/react-query'\nimport { ${camel}Keys } from './keys'\nimport { to${pascal} } from './mappers'\nimport { ${camel}Service } from './service'\n\nexport const ${camel}ListOptions = () =>\n  queryOptions({\n    queryKey: ${camel}Keys.lists(),\n    queryFn: () => ${camel}Service.list(),\n    select: (page) => ({ ...page, data: page.data.map(to${pascal}) }),\n  })\n\nexport const use${pascal}List = () => useQuery(${camel}ListOptions())\n`,
  'api/mutations.ts': `// useMutation hooks go here; invalidate via ${camel}Keys from ./keys.\nexport {}\n`,
  'components/index.ts': `export {}\n`,
  'index.ts': `// Public API of the ${name} feature. Keep api/service.ts and api/mappers.ts internal.\nexport * from './components'\nexport { ${camel}Keys } from './api/keys'\nexport { ${camel}ListOptions, use${pascal}List } from './api/queries'\nexport type { ${pascal} } from './types'\n`,
}
const tests = {
  [`tests/features/${name}/api/mappers.test.ts`]: `import { to${pascal} } from '@/features/${name}/api/mappers'\n\ndescribe('to${pascal}', () => {\n  it('maps the wire shape to the UI type', () => {\n    expect(to${pascal}({ id: 'a' })).toEqual({ id: 'a' })\n  })\n})\n`,
}
const write = (full, content) => {
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
}
for (const [path, content] of Object.entries(files))
  write(join(dir, path), content)
for (const [path, content] of Object.entries(tests))
  write(join(root, path), content)
console.log(
  `Created src/features/${name}. Next: add thin screens in app/(app)/${name}/ (index.tsx list, [id].tsx detail).`,
)
