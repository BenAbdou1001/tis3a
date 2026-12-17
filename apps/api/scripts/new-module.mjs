// Scaffolds src/modules/<name> or src/common/<name> with the mandatory structure.
// Run: pnpm --filter @tis3a/api new:module <kebab-name> [--scope user|public] [--no-table] [--kit]
// Rules: guides/backend/how-to-add-a-module.md
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const isKit = args.includes('--kit');
const noTable = args.includes('--no-table');
const scopeAt = args.indexOf('--scope');
const scope = scopeAt >= 0 ? args[scopeAt + 1] : 'user';
const name = args.find(
    (a, i) => !a.startsWith('--') && (scopeAt < 0 || i !== scopeAt + 1),
);

if (
    !name ||
    !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name) ||
    !['user', 'public'].includes(scope)
) {
    console.error(
        'Usage: pnpm --filter @tis3a/api new:module <kebab-case-name> [--scope user|public] [--no-table] [--kit]',
    );
    process.exit(1);
}
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = name.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
const c = P[0].toLowerCase() + P.slice(1);
const S = scope[0].toUpperCase() + scope.slice(1);
const tableName = name.replace(/-/g, '_').replace(/s?$/, 's');

if (isKit) {
    const kitDir = join(root, 'src/common', name);
    if (existsSync(kitDir)) {
        console.error(`common/${name} already exists`);
        process.exit(1);
    }

    const kitFiles = {
        [`${name}.module.ts`]: `import { Module } from '@nestjs/common';
import { ${P}Service } from '@common/${name}/services/${name}.service';

@Module({
    providers: [${P}Service],
    exports: [${P}Service],
})
export class ${P}Module {}
`,
        [`services/${name}.service.ts`]: `import { Injectable } from '@nestjs/common';

@Injectable()
export class ${P}Service {}
`,
    };

    const kitSpecs = {
        [`services/${name}.service.spec.ts`]: `import { ${P}Service } from '@common/${name}/services/${name}.service';

describe('${P}Service', () => {
    let service: ${P}Service;

    beforeEach(() => {
        service = new ${P}Service();
    });

    it('instantiates successfully', () => {
        expect(service).toBeDefined();
    });
});
`,
    };

    const write = (full, content) => {
        mkdirSync(dirname(full), { recursive: true });
        writeFileSync(full, content);
    };
    for (const [path, content] of Object.entries(kitFiles))
        write(join(kitDir, path), content);
    for (const [path, content] of Object.entries(kitSpecs))
        write(join(root, 'test/common', name, path), content);

    const commonModuleFile = join(root, 'src/common/common.module.ts');
    let commonModule = readFileSync(commonModuleFile, 'utf8');
    commonModule =
        `import { ${P}Module } from '@common/${name}/${name}.module';\n` +
        commonModule;
    commonModule = commonModule.replace(
        /imports:\s*\[([^\]]*)\]/,
        (_, list) =>
            `imports: [${list.trim() ? `${list.trim().replace(/,$/, '')}, ` : ''}${P}Module]`,
    );
    commonModule = commonModule.replace(
        /exports:\s*\[([^\]]*)\]/,
        (_, list) =>
            `exports: [${list.trim() ? `${list.trim().replace(/,$/, '')}, ` : ''}${P}Module]`,
    );
    writeFileSync(commonModuleFile, commonModule);

    console.log(
        `Created common/${name} kit module and registered in CommonModule.`,
    );
    process.exit(0);
}

const moduleDir = join(root, 'src/modules', name);
if (existsSync(moduleDir)) {
    console.error(`modules/${name} already exists`);
    process.exit(1);
}

const walk = dir =>
    readdirSync(dir).flatMap(f => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : [p];
    });
const used = walk(join(root, 'src'))
    .filter(f => f.endsWith('.status-code.enum.ts'))
    .flatMap(f =>
        [...readFileSync(f, 'utf8').matchAll(/=\s*(\d{5})/g)].map(m =>
            Number(m[1]),
        ),
    );
const base = Math.max(50900, ...used.map(v => Math.floor(v / 100) * 100)) + 100;

const publicTag =
    scope === 'public'
        ? `    @AppPublic({ reason: 'TODO: why this route needs no sign-in' })\n`
        : '';

const files = {
    [`${name}.repository.module.ts`]: `import { Module } from '@nestjs/common';
import { ${P}Repository } from '@modules/${name}/repositories/${name}.repository';

@Module({
    controllers: [],
    providers: [${P}Repository],
    exports: [${P}Repository],
    imports: [],
})
export class ${P}RepositoryModule {}
`,
    [`${name}.domain.module.ts`]: `import { Module } from '@nestjs/common';
import { ${P}Domain } from '@modules/${name}/domains/${name}.domain';
import { ${P}RepositoryModule } from '@modules/${name}/${name}.repository.module';
import { ${P}Util } from '@modules/${name}/utils/${name}.util';

@Module({
    controllers: [],
    providers: [${P}Domain, ${P}Util],
    exports: [${P}Domain, ${P}Util],
    imports: [${P}RepositoryModule],
})
export class ${P}DomainModule {}
`,
    [`${name}.http.module.ts`]: `import { Module } from '@nestjs/common';
import { ${P}DomainModule } from '@modules/${name}/${name}.domain.module';
import { ${P}HttpService } from '@modules/${name}/services/${name}.http.service';

@Module({
    controllers: [],
    providers: [${P}HttpService],
    exports: [${P}HttpService],
    imports: [${P}DomainModule],
})
export class ${P}HttpModule {}
`,
    ...(noTable
        ? {
              [`interfaces/${name}.interface.ts`]: `export interface I${P} {
    id: string;
    name: string;
}
`,
              [`interfaces/${name}.repository.interface.ts`]: `import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import type { I${P} } from '@modules/${name}/interfaces/${name}.interface';

export interface I${P}Repository {
    findWithPaginationOffset(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<I${P}>>;
    findOneById(id: string): Promise<I${P} | null>;
    create(dto: ${P}CreateRequestDto): Promise<I${P}>;
}
`,
              [`repositories/${name}.repository.ts`]: `import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import type { I${P} } from '@modules/${name}/interfaces/${name}.interface';
import type { I${P}Repository } from '@modules/${name}/interfaces/${name}.repository.interface';

@Injectable()
export class ${P}Repository implements I${P}Repository {
    constructor(private readonly paginationService: PaginationService) {}

    async findWithPaginationOffset(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<I${P}>> {
        return this.paginationService.toResponse([], 0, params);
    }

    async findOneById(_id: string): Promise<I${P} | null> {
        return null;
    }

    async create(dto: ${P}CreateRequestDto): Promise<I${P}> {
        return { id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11', name: dto.name };
    }
}
`,
          }
        : {
              [`tables/${name}.table.ts`]: `import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const ${c}Table = pgTable('${tableName}', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
`,
              [`interfaces/${name}.interface.ts`]: `import type { InferSelectModel } from 'drizzle-orm';
import type { ${c}Table } from '@modules/${name}/tables/${name}.table';

export type I${P} = InferSelectModel<typeof ${c}Table>;
`,
              [`interfaces/${name}.repository.interface.ts`]: `import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import type { I${P} } from '@modules/${name}/interfaces/${name}.interface';

export interface I${P}Repository {
    findWithPaginationOffset(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<I${P}>>;
    findOneById(id: string): Promise<I${P} | null>;
    create(dto: ${P}CreateRequestDto): Promise<I${P}>;
}
`,
              [`repositories/${name}.repository.ts`]: `import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import type { I${P} } from '@modules/${name}/interfaces/${name}.interface';
import type { I${P}Repository } from '@modules/${name}/interfaces/${name}.repository.interface';
import { ${c}Table } from '@modules/${name}/tables/${name}.table';

@Injectable()
export class ${P}Repository implements I${P}Repository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffset({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<IResponsePaginationReturn<I${P}>> {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(${c}Table)
                .orderBy(desc(${c}Table.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(${c}Table),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, { page, pageSize });
    }

    async findOneById(id: string): Promise<I${P} | null> {
        const rows = await this.databaseService.client
            .select()
            .from(${c}Table)
            .where(eq(${c}Table.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: ${P}CreateRequestDto): Promise<I${P}> {
        const rows = await this.databaseService.client
            .insert(${c}Table)
            .values(dto)
            .returning();

        return rows[0] as I${P};
    }
}
`,
          }),
    [`constants/${name}.constant.ts`]: `/**
 * Longest ${name} name accepted.
 * @public
 */
export const ${P}NameMaxLength = 120;
`,
    [`enums/${name}.status-code.enum.ts`]: `/**
 * Status codes raised by the \`${name}\` module.
 * @public
 */
export enum Enum${P}StatusCodeError {
    notFound = ${base},
}
`,
    [`exceptions/${name}.not-found.exception.ts`]: `import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { Enum${P}StatusCodeError } from '@modules/${name}/enums/${name}.status-code.enum';

/**
 * Raised when the requested ${name} does not exist.
 * @public
 */
export class ${P}NotFoundException extends AppBaseException {
    readonly module = '${name}';
    readonly statusCode = Enum${P}StatusCodeError.notFound;
    readonly statusCodeKey = Enum${P}StatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('${P} not found');
    }
}
`,
    [`dtos/${name}.dto.ts`]: `import { z } from 'zod';

/**
 * Shapes a ${name} on the wire.
 * @public
 */
export const ${P}Schema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * ${P} as it appears on the wire.
 * @public
 */
export type ${P}Dto = z.infer<typeof ${P}Schema>;
`,
    [`dtos/request/${name}.create.request.dto.ts`]: `import { z } from 'zod';
import { ${P}NameMaxLength } from '@modules/${name}/constants/${name}.constant';

/**
 * Validates the body for creating a ${name}.
 * @public
 */
export const ${P}CreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(${P}NameMaxLength),
});

/**
 * Body for creating a ${name}.
 * @public
 */
export type ${P}CreateRequestDto = z.infer<typeof ${P}CreateRequestSchema>;
`,
    [`dtos/request/${name}.get.request.dto.ts`]: `import { z } from 'zod';

/**
 * Validates the route params that address one ${name}.
 * @public
 */
export const ${P}GetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one ${name}.
 * @public
 */
export type ${P}GetRequestDto = z.infer<typeof ${P}GetRequestSchema>;
`,
    [`dtos/request/${name}.list.request.dto.ts`]: `import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the ${name} list.
 * @public
 */
export const ${P}ListRequestSchema = PaginationOffsetQuerySchema.extend({});

/**
 * Query of the ${name} list.
 * @public
 */
export type ${P}ListRequestDto = z.infer<typeof ${P}ListRequestSchema>;
`,
    [`domains/${name}.domain.ts`]: noTable
        ? `import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ${P}Dto } from '@modules/${name}/dtos/${name}.dto';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import { ${P}NotFoundException } from '@modules/${name}/exceptions/${name}.not-found.exception';

@Injectable()
export class ${P}Domain {
    constructor() {}

    async getListOffset(
        _params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<${P}Dto>> {
        return { data: [], total: 0, page: 1, pageSize: 20 };
    }

    async getOneById(_id: string): Promise<${P}Dto> {
        throw new ${P}NotFoundException();
    }

    async create(_dto: ${P}CreateRequestDto): Promise<${P}Dto> {
        return { id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11', name: 'Example' };
    }
}
`
        : `import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import { ${P}NotFoundException } from '@modules/${name}/exceptions/${name}.not-found.exception';
import type { I${P} } from '@modules/${name}/interfaces/${name}.interface';
import { ${P}Repository } from '@modules/${name}/repositories/${name}.repository';

@Injectable()
export class ${P}Domain {
    constructor(private readonly ${c}Repository: ${P}Repository) {}

    async getListOffset(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<I${P}>> {
        return this.${c}Repository.findWithPaginationOffset(params);
    }

    async getOneById(id: string): Promise<I${P}> {
        const ${c} = await this.${c}Repository.findOneById(id);
        if (!${c}) {
            throw new ${P}NotFoundException();
        }

        return ${c};
    }

    async create(dto: ${P}CreateRequestDto): Promise<I${P}> {
        return this.${c}Repository.create(dto);
    }
}
`,
    [`utils/${name}.util.ts`]: `import { Injectable } from '@nestjs/common';
import type { ${P}Dto } from '@modules/${name}/dtos/${name}.dto';

@Injectable()
export class ${P}Util {
    mapDto(entity: { id: string; name: string }): ${P}Dto {
        return { id: entity.id, name: entity.name };
    }
}
`,
    [`services/${name}.http.service.ts`]: `import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { ${P}Domain } from '@modules/${name}/domains/${name}.domain';
import type { ${P}Dto } from '@modules/${name}/dtos/${name}.dto';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import type { ${P}GetRequestDto } from '@modules/${name}/dtos/request/${name}.get.request.dto';
import type { ${P}ListRequestDto } from '@modules/${name}/dtos/request/${name}.list.request.dto';
import { ${P}Util } from '@modules/${name}/utils/${name}.util';

@Injectable()
export class ${P}HttpService {
    constructor(
        private readonly ${c}Domain: ${P}Domain,
        private readonly ${c}Util: ${P}Util,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffset(
        query: ${P}ListRequestDto,
    ): Promise<IResponsePaginationReturn<${P}Dto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } = await this.${c}Domain.getListOffset(params);
        const items = data.map(${c} => this.${c}Util.mapDto(${c}));

        return { data: items, ...others };
    }

    async getOneById({ id }: ${P}GetRequestDto): Promise<IResponseReturn<${P}Dto>> {
        const ${c} = await this.${c}Domain.getOneById(id);
        const data = this.${c}Util.mapDto(${c});

        return { data };
    }

    async create(dto: ${P}CreateRequestDto): Promise<IResponseReturn<${P}Dto>> {
        const ${c} = await this.${c}Domain.create(dto);
        const data = this.${c}Util.mapDto(${c});

        return { data };
    }
}
`,
    [`controllers/${name}.${scope}.controller.ts`]: `import { Controller, Get, Post } from '@nestjs/common';
${scope === 'public' ? "import { AppPublic } from '@app/decorators/app.decorator';\n" : ''}import { Body, Param, Query } from '@common/request/decorators/request.decorator';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import type { ${P}Dto } from '@modules/${name}/dtos/${name}.dto';
import { ${P}CreateRequestSchema } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import type { ${P}CreateRequestDto } from '@modules/${name}/dtos/request/${name}.create.request.dto';
import { ${P}GetRequestSchema } from '@modules/${name}/dtos/request/${name}.get.request.dto';
import type { ${P}GetRequestDto } from '@modules/${name}/dtos/request/${name}.get.request.dto';
import { ${P}ListRequestSchema } from '@modules/${name}/dtos/request/${name}.list.request.dto';
import type { ${P}ListRequestDto } from '@modules/${name}/dtos/request/${name}.list.request.dto';
import { ${P}HttpService } from '@modules/${name}/services/${name}.http.service';

@Controller({ version: '1', path: '/${name}' })
export class ${P}${S}Controller {
    constructor(private readonly ${c}HttpService: ${P}HttpService) {}

    @Get('/list')
${publicTag}    async list(
        @Query({ schema: ${P}ListRequestSchema }) query: ${P}ListRequestDto,
    ): Promise<IResponsePaginationReturn<${P}Dto>> {
        return this.${c}HttpService.getListOffset(query);
    }

    @Get('/get/:id')
${publicTag}    async get(
        @Param({ schema: ${P}GetRequestSchema }) params: ${P}GetRequestDto,
    ): Promise<IResponseReturn<${P}Dto>> {
        return this.${c}HttpService.getOneById(params);
    }

    @Post('/create')
${publicTag}    async create(
        @Body({ schema: ${P}CreateRequestSchema }) body: ${P}CreateRequestDto,
    ): Promise<IResponseReturn<${P}Dto>> {
        return this.${c}HttpService.create(body);
    }
}
`,
};

const specs = {
    [`utils/${name}.util.spec.ts`]: `import { ${P}Util } from '@modules/${name}/utils/${name}.util';

describe('${P}Util', () => {
    const util = new ${P}Util();

    it('maps an entity to a DTO', () => {
        expect(util.mapDto({ id: 'a', name: 'Example' })).toEqual({
            id: 'a',
            name: 'Example',
        });
    });
});
`,
    [`domains/${name}.domain.spec.ts`]: noTable
        ? `import { ${P}NotFoundException } from '@modules/${name}/exceptions/${name}.not-found.exception';
import { ${P}Domain } from '@modules/${name}/domains/${name}.domain';

describe('${P}Domain', () => {
    let domain: ${P}Domain;

    beforeEach(() => {
        domain = new ${P}Domain();
    });

    it('throws ${P}NotFoundException on getOneById', async () => {
        await expect(domain.getOneById('nope')).rejects.toThrow(${P}NotFoundException);
    });

    it('creates successfully', async () => {
        const result = await domain.create({ name: 'Example' });
        expect(result.name).toBe('Example');
    });
});
`
        : `import { ${P}NotFoundException } from '@modules/${name}/exceptions/${name}.not-found.exception';
import { ${P}Domain } from '@modules/${name}/domains/${name}.domain';
import type { ${P}Repository } from '@modules/${name}/repositories/${name}.repository';

describe('${P}Domain', () => {
    const ${c}Repository = {
        findWithPaginationOffset: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new ${P}Domain(${c}Repository as unknown as ${P}Repository);

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('returns the page from the repository', async () => {
        ${c}Repository.findWithPaginationOffset.mockResolvedValue({
            data: [],
            total: 0,
            page: 1,
            pageSize: 20,
        });

        const result = await domain.getListOffset({ page: 1, pageSize: 20, limit: 20, offset: 0 });

        expect(result.total).toBe(0);
        expect(${c}Repository.findWithPaginationOffset).toHaveBeenCalledOnce();
    });

    it('returns the entity when it exists', async () => {
        ${c}Repository.findOneById.mockResolvedValue({ id: 'a', name: 'Example' });

        const result = await domain.getOneById('a');

        expect(result.id).toBe('a');
    });

    it('throws ${P}NotFoundException when missing', async () => {
        ${c}Repository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById('missing')).rejects.toThrow(${P}NotFoundException);
    });
});
`,
    [`services/${name}.http.service.spec.ts`]: `import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { ${P}Domain } from '@modules/${name}/domains/${name}.domain';
import { ${P}HttpService } from '@modules/${name}/services/${name}.http.service';
import { ${P}Util } from '@modules/${name}/utils/${name}.util';

describe('${P}HttpService', () => {
    const ${c}Domain = { getListOffset: vi.fn() };
    const paginationService = {
        offset: vi.fn().mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new ${P}HttpService(
        ${c}Domain as unknown as ${P}Domain,
        new ${P}Util(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const ${c} = { id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11', name: 'Example' };
        ${c}Domain.getListOffset.mockResolvedValue({ data: [${c}], total: 1, page: 1, pageSize: 20 });

        const result = await service.getListOffset({ page: 1, pageSize: 20 });

        expect(result).toEqual({
            data: [{ id: ${c}.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
`,
};

const intSpecs = noTable
    ? {}
    : {
          [`repositories/${name}.repository.int.spec.ts`]: `import { PaginationService } from '@common/pagination/services/pagination.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { ${P}Repository } from '@modules/${name}/repositories/${name}.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('${P}Repository (PostgreSQL)', () => {
    const make = (database: Pick<DatabaseService, 'client' | 'withTransaction'>): ${P}Repository =>
        new ${P}Repository(database as DatabaseService, new PaginationService());

    it('creates a row and reads it back', async () => {
        await withIsolatedDatabase(async database => {
            const repository = make(database);
            const created = await repository.create({ name: 'Example' });

            expect(await repository.findOneById(created.id)).toMatchObject({ name: 'Example' });
            expect((await repository.findWithPaginationOffset({ page: 1, pageSize: 20, limit: 20, offset: 0 })).total).toBe(1);
        });
    });
});
`,
      };

const write = (full, content) => {
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
};
for (const [path, content] of Object.entries(files))
    write(join(moduleDir, path), content);
for (const [path, content] of Object.entries(intSpecs))
    write(join(root, 'test-int/modules', name, path), content);
for (const [path, content] of Object.entries(specs))
    write(join(root, 'test/modules', name, path), content);

const routerFile = join(root, `src/router/http/router.http.${scope}.module.ts`);
let router = readFileSync(routerFile, 'utf8');
router = router.replace(
    "import { Module } from '@nestjs/common';",
    `import { Module } from '@nestjs/common';\nimport { ${P}${S}Controller } from '@modules/${name}/controllers/${name}.${scope}.controller';\nimport { ${P}HttpModule } from '@modules/${name}/${name}.http.module';`,
);
router = router.replace(
    /controllers:\s*\[([^\]]*)\]/,
    (_, list) =>
        `controllers: [${list.trim() ? `${list.trim().replace(/,$/, '')}, ` : ''}${P}${S}Controller]`,
);
router = router.replace(
    /imports:\s*\[([^\]]*)\]/,
    (_, list) =>
        `imports: [${list.trim() ? `${list.trim().replace(/,$/, '')}, ` : ''}${P}HttpModule]`,
);
writeFileSync(routerFile, router);

// every status-code enum is documented in the OpenAPI description (test/configs/swagger.config.spec.ts)
const swaggerFile = join(root, 'src/configs/swagger.config.ts');
let swagger = readFileSync(swaggerFile, 'utf8');
swagger = swagger.replace(
    "import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';",
    `import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';\nimport { Enum${P}StatusCodeError } from '@modules/${name}/enums/${name}.status-code.enum';`,
);
swagger = swagger.replace(
    /(SwaggerStatusCodeEnums: Record<string, object> = \{[^}]*?)(\n\};)/,
    (_, body, end) => `${body}\n    '${name}': Enum${P}StatusCodeError,${end}`,
);
writeFileSync(swaggerFile, swagger);

console.log(
    `Created modules/${name} (scope ${scope}, status codes from ${base}). Next: edit the table, run "pnpm --filter @tis3a/api db:generate", replace placeholders, then format, check:arch, tsc, test and boot.`,
);
