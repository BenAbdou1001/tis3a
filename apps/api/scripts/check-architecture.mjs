// Fails when src/ or test/ breaks the backend architecture in guides/backend. Run: pnpm check:arch
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const test = join(root, 'test');
const quiet = process.argv.includes('--quiet');
const errors = [];
const fail = (file, rule, msg) => errors.push(`${file}: [${rule}] ${msg}`);

const ROLES = new Set([
    'domain',
    'service',
    'repository',
    'controller',
    'guard',
    'strategy',
    'decorator',
    'interceptor',
    'filter',
    'middleware',
    'pipe',
    'processor',
    'indicator',
    'factory',
    'validation',
    'util',
    'queue',
    'cache',
    'dto',
    'module',
    'enum',
    'constant',
    'interface',
    'exception',
    'contract',
    'config',
    'table',
]);
const HTTP_EXCEPTIONS = [
    'HttpException',
    'BadRequestException',
    'NotFoundException',
    'ForbiddenException',
    'UnauthorizedException',
    'ConflictException',
    'InternalServerErrorException',
    'UnprocessableEntityException',
];
const NEEDS_PUBLIC_TAG =
    /\.(dto|enum|exception|constant|contract|decorator)\.ts$/;
const NEEDS_SPEC_DIRS = [
    'domains',
    'services',
    'utils',
    'guards',
    'pipes',
    'filters',
];
const NO_SPEC_PREFIXES = ['common/database/services/'];

const posix = p => p.split(sep).join('/');
const walk = dir =>
    existsSync(dir)
        ? readdirSync(dir).flatMap(name => {
              const p = join(dir, name);
              return statSync(p).isDirectory() ? walk(p) : [p];
          })
        : [];
const lowerFirst = s => s[0].toLowerCase() + s.slice(1);
const pascal = s => s.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());

const srcFiles = walk(src).filter(f => f.endsWith('.ts'));
const testFiles = walk(test).filter(f => f.endsWith('.ts'));
const statusCodes = new Map();
const moduleEdges = new Map();

function owner(rel) {
    const m = rel.match(/^modules\/([^/]+)\//);
    if (m) return { kind: 'module', name: m[1] };
    const c = rel.match(/^common\/([^/]+)\//);
    if (c) return { kind: 'common', name: c[1] };
    if (rel.startsWith('app/')) return { kind: 'app', name: 'app' };
    if (rel.startsWith('router/')) return { kind: 'router', name: 'router' };
    return { kind: 'root', name: null };
}

function parseImports(text) {
    const out = [];
    const re =
        /import\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]/g;
    for (const m of text.matchAll(re)) {
        out.push({
            isType: Boolean(m[1]),
            clause: m[2] ?? '',
            spec: m[3] ?? m[4],
        });
    }
    return out;
}

function checkJsdocPublic(rel, lines) {
    lines.forEach((line, i) => {
        if (
            !/^export\s+(abstract\s+)?(const|type|enum|class|interface|function)\s/.test(
                line,
            )
        )
            return;
        let j = i - 1;
        while (j >= 0 && lines[j].trim() === '') j--;
        if (j < 0 || !lines[j].trim().endsWith('*/'))
            return fail(
                rel,
                'public-tag',
                `line ${i + 1}: export needs a JSDoc ending in @public`,
            );
        let k = j;
        while (k >= 0 && !lines[k].includes('/**')) k--;
        if (!lines.slice(k, j + 1).some(l => l.includes('@public')))
            fail(rel, 'public-tag', `line ${i + 1}: JSDoc must carry @public`);
    });
}

for (const file of srcFiles) {
    const rel = posix(relative(src, file));
    const text = readFileSync(file, 'utf8');
    const lines = text.split('\n');
    const { kind, name: ownerName } = owner(rel);
    const base = basename(rel, '.ts');
    const parts = base.split('.');
    const folder = rel.split('/').slice(-2, -1)[0];
    const imports = parseImports(text);

    // naming
    const exempt = rel === 'main.ts' || rel === 'configs/index.ts';
    if (!exempt) {
        const role = parts.at(-1);
        const prefix =
            kind === 'root'
                ? null
                : kind === 'app' || kind === 'router'
                  ? ownerName
                  : ownerName;
        if (!ROLES.has(role))
            fail(
                rel,
                'naming',
                `role suffix ".${role}" is not in the closed list`,
            );
        if (role === 'config' && !rel.startsWith('configs/'))
            fail(rel, 'naming', '.config only under src/configs');
        if (role === 'table' && !/^modules\/[^/]+\/tables\//.test(rel))
            fail(rel, 'naming', '.table only under modules/<m>/tables');
        if (rel === 'common/common.module.ts') {
            // composition root of the kit
        } else if (rel.startsWith('configs/')) {
            if (role !== 'config')
                fail(rel, 'naming', 'files under configs end in .config.ts');
        } else if (prefix && parts[0] !== prefix) {
            fail(
                rel,
                'naming',
                `file must start with "${prefix}." (module prefix)`,
            );
        }
        const nameParts = parts.length - 1;
        if (nameParts > (role === 'interface' ? 3 : 4))
            fail(
                rel,
                'naming',
                'too many dot segments; join extra words with "-"',
            );
    }

    // imports
    for (const imp of imports) {
        const { spec, clause, isType } = imp;
        if (spec.startsWith('.'))
            fail(rel, 'alias', `relative import "${spec}"; use a path alias`);
        if (
            /^@(app|common|configs|modules|router|test)\//.test(spec) &&
            /\.(ts|js)$/.test(spec)
        )
            fail(
                rel,
                'alias',
                `alias import "${spec}" must not carry an extension`,
            );
        if (spec === 'crypto' || spec === 'fs' || spec === 'path')
            fail(rel, 'node-prefix', `use "node:${spec}"`);
        if (
            spec === '@nestjs/common' &&
            folder !== 'filters' &&
            HTTP_EXCEPTIONS.some(e => new RegExp(`\\b${e}\\b`).test(clause))
        )
            fail(
                rel,
                'exceptions',
                'feature code throws AppBaseException subclasses, never Nest HTTP exceptions',
            );
        if (/^drizzle-orm(\/|$)/.test(spec) && !isType) {
            const ok =
                /^(modules\/[^/]+\/(repositories|tables)\/|common\/database\/)/.test(
                    rel,
                );
            if (!ok)
                fail(
                    rel,
                    'database',
                    'drizzle-orm is a repository/table/common-database concern',
                );
        }
        if (kind === 'common' && /^@modules\//.test(spec))
            fail(rel, 'common', 'src/common must not import src/modules');

        const target = spec.match(/^@modules\/([^/]+)\/(.+)$/);
        if (target && kind === 'module') {
            const [, tModule, tPath] = target;
            if (tModule !== ownerName) {
                // a table may reference another module's table (foreign key); nothing else reaches into tables/
                const forbidden =
                    folder === 'tables'
                        ? /^(repositories\/|.*\.repository\.module$|.*\.http\.module$|services\/|controllers\/)/
                        : /^(repositories\/|.*\.repository\.module$|.*\.http\.module$|services\/|controllers\/|tables\/)/;
                if (forbidden.test(tPath))
                    fail(
                        rel,
                        'cross-module',
                        `reaches into "${tModule}" internals ("${tPath}"); import its domain module/domain only`,
                    );
                if (folder === 'utils' && /^utils\//.test(tPath))
                    fail(
                        rel,
                        'cross-module',
                        'a util never imports another module util',
                    );
            }
        }
        if (target && kind === 'module') {
            const [, tModule, tPath] = target;
            if (
                /\.repository\.module$/.test(tPath) &&
                !(
                    tModule === ownerName &&
                    base === `${ownerName}.domain.module`
                )
            )
                fail(
                    rel,
                    'wiring',
                    'a repository module is imported only by its own domain module',
                );
        }
    }

    // layer rules
    const importSpecs = imports.map(i => i.spec);
    const anyImport = re =>
        importSpecs.some(s => /^@modules\//.test(s) && re.test(s));
    if (kind === 'module') {
        if (folder === 'repositories') {
            if (
                anyImport(/\/(domains|services|controllers|exceptions)\//) ||
                anyImport(/dtos\/response/)
            )
                fail(
                    rel,
                    'layer',
                    'a repository never imports domains, services, controllers, exceptions or response DTOs',
                );
            if (anyImport(/\/repositories\//))
                fail(
                    rel,
                    'layer',
                    'a repository never injects or calls another repository',
                );
            if (/\bthrow\s/.test(text))
                fail(
                    rel,
                    'layer',
                    'a repository throws nothing; the domain decides',
                );
            const cls = text.match(
                /export class (\w+)Repository\s+implements\s+(\w+)/,
            );
            if (!cls)
                fail(
                    rel,
                    'repository',
                    'a repository class must `implements I<Name>Repository`',
                );
            else if (cls[2] !== `I${cls[1]}Repository`)
                fail(
                    rel,
                    'repository',
                    `implements ${cls[2]}, expected I${cls[1]}Repository`,
                );
            const ifaceFile = join(
                src,
                'modules',
                ownerName,
                'interfaces',
                `${base}.interface.ts`,
            );
            if (!existsSync(ifaceFile))
                fail(
                    rel,
                    'repository',
                    `missing interfaces/${base}.interface.ts`,
                );
        }
        if (folder === 'domains') {
            if (
                anyImport(/dtos\/response/) ||
                anyImport(/\/(services|controllers)\//)
            )
                fail(
                    rel,
                    'layer',
                    'a domain never imports response DTOs, HTTP services or controllers',
                );
            if (/databaseService\.client/.test(text))
                fail(
                    rel,
                    'layer',
                    'a domain never queries; it may inject DatabaseService only for withTransaction',
                );
            if (/export interface I\w*Domain\b/.test(text))
                fail(
                    rel,
                    'header-interface',
                    'a domain gets no header interface',
                );
        }
        if (folder === 'services') {
            if (anyImport(/\/(repositories|exceptions)\//))
                fail(
                    rel,
                    'layer',
                    'an HTTP service reaches no repository and imports no exception',
                );
            if (/\bthrow\s/.test(text))
                fail(
                    rel,
                    'layer',
                    'an HTTP service throws nothing; the domain owns rules',
                );
            if (/databaseService/.test(text))
                fail(
                    rel,
                    'layer',
                    'an HTTP service never touches the database',
                );
        }
        if (folder === 'controllers') {
            if (anyImport(/\/(domains|repositories|utils|tables)\//))
                fail(
                    rel,
                    'layer',
                    'a controller talks to its HTTP service only',
                );
            if (/\b(try|catch)\b\s*[({]/.test(text))
                fail(
                    rel,
                    'layer',
                    'a controller does not catch exceptions; the filters own that',
                );
            for (const imp of imports)
                if (
                    imp.spec === '@nestjs/common' &&
                    /\b(Body|Query|Param)\b/.test(imp.clause)
                )
                    fail(
                        rel,
                        'validation',
                        'import Body/Query/Param from @common/request/decorators/request.decorator',
                    );
            const cls = text.match(/export class (\w+)Controller/);
            if (
                cls &&
                !new RegExp(`${pascal(ownerName)}(Public|User)Controller`).test(
                    cls[0],
                )
            )
                fail(
                    rel,
                    'naming',
                    'controller class is <Module><Scope>Controller',
                );
            const routeRegex =
                /((?:@[A-Za-z0-9_]+(?:\([^)]*\))?\s*)+)(?:async\s+)?(\w+)\s*\(/g;
            let m;
            while ((m = routeRegex.exec(text)) !== null) {
                const [, decorators, methodName] = m;
                if (!/@(Get|Post|Put|Delete|Patch)\b/.test(decorators))
                    continue;
                const isPublic = /@AppPublic\b/.test(decorators);
                if (rel.endsWith('.public.controller.ts') && !isPublic)
                    fail(
                        rel,
                        'security',
                        `route "${methodName}" in a public controller must declare @AppPublic({ reason })`,
                    );
                if (!rel.endsWith('.public.controller.ts') && isPublic)
                    fail(
                        rel,
                        'security',
                        `route "${methodName}" is @AppPublic but lives in a guarded scope; move it to <module>.public.controller.ts`,
                    );
            }
        }
        if (folder === 'utils') {
            if (anyImport(/\/repositories\//) || anyImport(/database\.service/))
                fail(
                    rel,
                    'layer',
                    'a util never injects a repository or the database',
                );
            if (/\bthrow\s/.test(text))
                fail(
                    rel,
                    'layer',
                    'a util returns the exception; the caller throws',
                );
        }
        if (folder === 'dtos' || rel.includes('/dtos/')) {
            if (anyImport(/\/(repositories|domains|services)\//))
                fail(rel, 'layer', 'a DTO file imports no behaviour');
            for (const m of text.matchAll(/export const (\w+)Schema\b/g))
                if (!new RegExp(`export type ${m[1]}Dto\\b`).test(text))
                    fail(
                        rel,
                        'dto',
                        `${m[1]}Schema needs a matching ${m[1]}Dto type`,
                    );
            if (!/\.dto\.ts$/.test(rel))
                fail(rel, 'naming', 'DTO files end in .dto.ts');
            if (/dtos\/request\//.test(rel) && !/\.request\.dto\.ts$/.test(rel))
                fail(
                    rel,
                    'naming',
                    'files in dtos/request end in .request.dto.ts',
                );
            if (
                /dtos\/response\//.test(rel) &&
                !/\.response\.dto\.ts$/.test(rel)
            )
                fail(
                    rel,
                    'naming',
                    'files in dtos/response end in .response.dto.ts',
                );
        }
        if (folder === 'tables') {
            if (
                imports.some(
                    i =>
                        !i.isType &&
                        /^@(nestjs|app|common|modules)/.test(i.spec) &&
                        !/^@modules\/[^/]+\/tables\/[^/]+\.table$/.test(i.spec),
                )
            )
                fail(
                    rel,
                    'database',
                    'a table file imports only drizzle-orm and other tables (foreign keys)',
                );
        }
        if (/\.module\.ts$/.test(rel)) {
            if (!/controllers:\s*\[\s*\]/.test(text))
                fail(
                    rel,
                    'wiring',
                    'feature modules keep `controllers: []`; routes register in src/router',
                );
            if (
                /\.repository\.module\.ts$/.test(rel) &&
                !/imports:\s*\[\s*\]/.test(text)
            )
                fail(rel, 'wiring', 'a repository module imports nothing');
            if (/providers:\s*\[\s*\]/.test(text))
                fail(
                    rel,
                    'wiring',
                    'empty providers: the module should not exist',
                );
        }
        if (folder === 'interfaces') {
            for (const m of text.matchAll(/^export (?:interface|type) (\w+)/gm))
                if (!/^I[A-Z]/.test(m[1]))
                    fail(rel, 'naming', `type "${m[1]}" must start with I`);
            if (
                /export (?:interface|type) I\w+(HttpService|Domain|ProcessorService|Util)\b/.test(
                    text,
                )
            )
                fail(
                    rel,
                    'header-interface',
                    'no header interface for domain/service/util',
                );
        }
    }
    if (
        folder === 'exceptions' &&
        rel !== 'app/exceptions/app.base.exception.ts'
    ) {
        const classes = [...text.matchAll(/export class (\w+)/g)];
        if (classes.length !== 1)
            fail(rel, 'exception', 'exactly one exception class per file');
        if (!/extends AppBaseException/.test(text))
            fail(rel, 'exception', 'must extend AppBaseException');
        if (
            ownerName &&
            kind === 'module' &&
            !new RegExp(`module = '${ownerName}'`).test(text)
        )
            fail(rel, 'exception', `module must be '${ownerName}'`);
        if (
            !/statusCodeKey = Enum\w+StatusCodeError\[this\.statusCode\]/.test(
                text,
            ) &&
            !/AppBaseException\s*\{/.test(text.split('\n')[0]) &&
            !/abstract/.test(text)
        )
            fail(
                rel,
                'exception',
                'statusCodeKey must reverse-look-up this.statusCode on the status-code enum',
            );
        if (/statusCode\s*=\s*\d/.test(text))
            fail(
                rel,
                'exception',
                'status code is an enum member, never a number literal',
            );
    }
    if (folder === 'enums') {
        for (const m of text.matchAll(/export enum (\w+)/g))
            if (!/^Enum[A-Z]/.test(m[1]))
                fail(rel, 'naming', `enum "${m[1]}" must start with Enum`);
        for (const m of text.matchAll(/^\s{4}(\w+)\s*=/gm))
            if (!/^[a-z]/.test(m[1]))
                fail(rel, 'naming', `enum key "${m[1]}" must be camelCase`);
        if (/\.status-code\.enum\.ts$/.test(rel)) {
            const en = text.match(/export enum (\w+)/)?.[1];
            if (en && !/^Enum\w+StatusCodeError$/.test(en))
                fail(
                    rel,
                    'status-code',
                    'status-code enum is Enum<Module>StatusCodeError',
                );
            const values = [...text.matchAll(/=\s*(\d+)/g)].map(m => m[1]);
            const hundreds = new Set();
            for (const v of values) {
                if (v.length !== 5)
                    fail(rel, 'status-code', `${v} is not 5 digits`);
                if (statusCodes.has(v))
                    fail(
                        rel,
                        'status-code',
                        `${v} already used in ${statusCodes.get(v)}`,
                    );
                statusCodes.set(v, rel);
                hundreds.add(v.slice(0, 3));
            }
            if (hundreds.size > 1)
                fail(
                    rel,
                    'status-code',
                    'one enum owns one 5-digit hundred block',
                );
        }
    }
    if (folder === 'constants') {
        for (const m of text.matchAll(/^export const (\w+)/gm))
            if (!/^[A-Z][A-Za-z0-9]*$/.test(m[1]))
                fail(rel, 'naming', `constant "${m[1]}" must be PascalCase`);
        if (!/^export /m.test(text))
            fail(rel, 'constants', 'empty constants file; delete it');
    }
    if (NEEDS_PUBLIC_TAG.test(rel)) checkJsdocPublic(rel, lines);

    // injected field naming
    for (const m of text.matchAll(
        /(?:private|protected)\s+readonly\s+(\w+):\s+([A-Z]\w+)/g,
    )) {
        if (
            /(Domain|Service|Repository|Util|Cache|Queue|Factory|Guard)$/.test(
                m[2],
            ) &&
            m[1] !== lowerFirst(m[2])
        )
            fail(
                rel,
                'naming',
                `injected field "${m[1]}" must be "${lowerFirst(m[2])}"`,
            );
    }

    // private methods above public ones
    let seenPublic = false;
    for (const [i, line] of lines.entries()) {
        const m = line.match(
            /^ {4}(private |protected )?(?:static )?(?:async )?([A-Za-z_]\w*)\s*(?:<[^>]*>)?\(/,
        );
        if (
            !m ||
            ['constructor', 'if', 'for', 'while', 'switch', 'return'].includes(
                m[2],
            )
        )
            continue;
        if (m[1]) {
            if (seenPublic)
                fail(
                    rel,
                    'class-layout',
                    `line ${i + 1}: private method "${m[2]}" must sit above the public methods`,
                );
        } else seenPublic = true;
    }

    // misc bans
    if (/\bforwardRef\b/.test(text))
        fail(
            rel,
            'wiring',
            'forwardRef is never the fix; a cycle means the module boundary is wrong',
        );
    if (kind === 'module')
        for (const imp of imports) {
            const t = imp.spec.match(/^@modules\/([^/]+)\//)?.[1];
            if (t && t !== ownerName && !imp.isType) {
                if (!moduleEdges.has(ownerName))
                    moduleEdges.set(ownerName, new Set());
                moduleEdges.get(ownerName).add(t);
            }
        }
    if (/\/\/\s*(@note|NOTE|XXX|HACK)\b/.test(text))
        fail(rel, 'comments', '@note/NOTE/XXX/HACK comments are banned');
    if (/@(param|returns|example|template|throws|remarks)\b/.test(text))
        fail(rel, 'comments', 'banned JSDoc tag');
    if (/\bconsole\.\w+\(/.test(text))
        fail(rel, 'console', 'use the Nest Logger, never console');
    if (/process\.env/.test(text) && !rel.startsWith('configs/'))
        fail(
            rel,
            'config',
            'process.env is read in src/configs only; inject ConfigService',
        );
    if (/Math\.random\(/.test(text)) fail(rel, 'security', 'use node:crypto');
    if (/^export default/m.test(text) && !rel.startsWith('configs/'))
        fail(rel, 'exports', 'no default exports outside src/configs');
    if (/\.query\.\w+\.(findMany|findFirst)/.test(text))
        fail(
            rel,
            'database',
            'use the SQL-like builder, not the relational query API',
        );
    if (
        /\.client\b/.test(text) &&
        !/^(modules\/[^/]+\/repositories\/|common\/database\/)/.test(rel)
    )
        fail(
            rel,
            'database',
            '.client is reachable from repositories and common/database only',
        );

    // spec mirror
    if (
        NEEDS_SPEC_DIRS.includes(folder) &&
        !NO_SPEC_PREFIXES.some(p => rel.startsWith(p))
    ) {
        const spec = join(test, dirname(rel), `${base}.spec.ts`);
        if (!existsSync(spec))
            fail(rel, 'test', `missing test/${posix(relative(test, spec))}`);
    }
}

// router rules
for (const file of srcFiles.filter(f =>
    posix(relative(src, f)).startsWith('router/http/'),
)) {
    const rel = posix(relative(src, file));
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(
        /@modules\/([^/]+)\/controllers\/\1\.\w+\.controller/g,
    )) {
        if (!new RegExp(`@modules/${m[1]}/${m[1]}\\.http\\.module`).test(text))
            fail(
                rel,
                'router',
                `controller of "${m[1]}" is registered without importing ${pascal(m[1])}HttpModule`,
            );
    }
}

// tests mirror src
for (const file of testFiles) {
    const rel = posix(relative(test, file));
    const text = readFileSync(file, 'utf8');
    if (!rel.endsWith('.spec.ts'))
        fail(`test/${rel}`, 'test', 'test files end in .spec.ts');
    if (parseImports(text).some(i => i.spec.startsWith('.')))
        fail(`test/${rel}`, 'alias', 'relative import in a spec');
    if (rel.endsWith('.e2e.spec.ts')) continue;
    const twin = join(src, rel.replace(/\.spec\.ts$/, '.ts'));
    if (!existsSync(twin))
        fail(
            `test/${rel}`,
            'test',
            `no source twin src/${posix(relative(src, twin))}`,
        );
}

// modules: dependencies go one way (runtime imports; type-only imports do not create a Nest dependency)
{
    const state = new Map();
    const visit = (node, path) => {
        state.set(node, 'open');
        for (const next of moduleEdges.get(node) ?? []) {
            if (state.get(next) === 'open')
                fail(
                    `modules/${node}`,
                    'cycle',
                    `module cycle ${[...path, node, next].join(' -> ')}; split the shared rule out or invert the dependency`,
                );
            else if (!state.has(next)) visit(next, [...path, node]);
        }
        state.set(node, 'done');
    };
    for (const node of moduleEdges.keys())
        if (!state.has(node)) visit(node, []);
}

// router: a scope module registers only its own scope's controllers
for (const scope of ['public', 'user']) {
    const file = join(src, `router/http/router.http.${scope}.module.ts`);
    if (!existsSync(file)) {
        fail(
            `router/http/router.http.${scope}.module.ts`,
            'router',
            'missing scope module',
        );
        continue;
    }
    for (const m of readFileSync(file, 'utf8').matchAll(
        /controllers\/[\w-]+\.(\w+)\.controller'/g,
    ))
        if (m[1] !== scope)
            fail(
                `router/http/router.http.${scope}.module.ts`,
                'router',
                `registers a ${m[1]} controller in the ${scope} scope`,
            );
}

// modules: required files
const modulesDir = join(src, 'modules');
if (existsSync(modulesDir)) {
    for (const name of readdirSync(modulesDir)) {
        const dir = join(modulesDir, name);
        if (!statSync(dir).isDirectory()) continue;
        const files = new Set(walk(dir).map(f => posix(relative(dir, f))));
        // a composing module owns no table and therefore no repository (guides/backend/architecture.md)
        if (
            [...files].some(f => f.startsWith('tables/')) &&
            !files.has(`${name}.repository.module.ts`)
        )
            fail(
                `modules/${name}`,
                'module',
                `missing ${name}.repository.module.ts`,
            );
        if (!files.has(`${name}.domain.module.ts`))
            fail(
                `modules/${name}`,
                'module',
                `missing ${name}.domain.module.ts`,
            );
        if (
            [...files].some(f => f.startsWith('controllers/')) &&
            !files.has(`${name}.http.module.ts`)
        )
            fail(
                `modules/${name}`,
                'module',
                `controllers need ${name}.http.module.ts`,
            );
        const has = folder => [...files].some(f => f.startsWith(`${folder}/`));
        for (const folder of [
            'domains',
            'interfaces',
            'dtos',
            'enums',
            'exceptions',
        ])
            if (!has(folder))
                fail(
                    `modules/${name}`,
                    'module',
                    `missing required folder ${folder}/`,
                );
        // a module that composes other modules (days, today, weeks, insights, account) owns no table; a table always has its repository
        if (has('tables') && !has('repositories'))
            fail(
                `modules/${name}`,
                'module',
                'a table has its repository: tables/ needs repositories/',
            );
        const enums = [...files].filter(f =>
            /^enums\/.+\.status-code\.enum\.ts$/.test(f),
        );
        if (
            enums.length !== 1 ||
            enums[0] !== `enums/${name}.status-code.enum.ts`
        )
            fail(
                `modules/${name}`,
                'status-code',
                `exactly one status-code block: enums/${name}.status-code.enum.ts`,
            );
        for (const f of files) {
            if (
                /^repositories\/.+\.repository\.ts$/.test(f) &&
                !files.has(
                    `interfaces/${f.slice(13).replace(/\.ts$/, '.interface.ts')}`,
                )
            )
                fail(
                    `modules/${name}/${f}`,
                    'repository',
                    'missing header interface',
                );
        }
    }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const FORBIDDEN_DEPS = [
    '@prisma/client',
    'prisma',
    'typeorm',
    'mongoose',
    'sequelize',
    '@mikro-orm/core',
    'knex',
    'ioredis',
    'redis',
    'bullmq',
    '@nestjs/bullmq',
    '@nestjs/bull',
    'class-validator',
    'class-transformer',
    'joi',
    'lodash',
    'moment',
    'express-session',
    'passport',
    '@nestjs/passport',
    'passport-jwt',
    'passport-local',
    'passport-google-oauth20',
    '@nestjs/jwt',
    'jsonwebtoken',
    'bcrypt',
    'bcryptjs',
    'argon2',
    'google-auth-library',
    'cookie-parser',
    'axios',
    'got',
    'node-fetch',
    'yup',
    'valibot',
    'drizzle-zod',
];
for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }))
    if (FORBIDDEN_DEPS.includes(dep))
        fail(
            'package.json',
            'stack',
            `"${dep}" is outside the chosen backend stack (see guides/backend/architecture.md)`,
        );

if (errors.length) {
    console.error(
        `Backend architecture check failed (${errors.length}):\n- ${errors.join('\n- ')}\nRules: guides/backend/`,
    );
    process.exit(1);
}
if (!quiet) console.log('Backend architecture check passed');
