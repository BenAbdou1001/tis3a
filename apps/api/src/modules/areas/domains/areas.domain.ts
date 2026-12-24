import { Injectable } from '@nestjs/common';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { CacheService } from '@common/cache/services/cache.service';
import { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import type { AreasCreateRequestDto } from '@modules/areas/dtos/request/areas.create.request.dto';
import type { AreasUpdateRequestDto } from '@modules/areas/dtos/request/areas.update.request.dto';
import { AreasHasOpenTasksException } from '@modules/areas/exceptions/areas.has-open-tasks.exception';
import { AreasNameTakenException } from '@modules/areas/exceptions/areas.name-taken.exception';
import { AreasNotFoundException } from '@modules/areas/exceptions/areas.not-found.exception';
import type {
    IAreasOpenTasksLookup,
    IAreasWithSubCategories,
} from '@modules/areas/interfaces/areas.interface';
import { AreasRepository } from '@modules/areas/repositories/areas.repository';
import { AreasUtil } from '@modules/areas/utils/areas.util';

@Injectable()
export class AreasDomain {
    private openTasks?: IAreasOpenTasksLookup;

    constructor(
        private readonly areasRepository: AreasRepository,
        private readonly areasUtil: AreasUtil,
        private readonly databaseService: DatabaseService,
        private readonly databaseUtil: DatabaseUtil,
        private readonly cacheService: CacheService,
    ) {}

    private async loadList(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAreasWithSubCategories[]> {
        const areas = await this.areasRepository.findActive(userId, tx);
        const subCategories = await this.areasRepository.findSubCategories(
            userId,
            areas.map(({ id }) => id),
            tx,
        );

        return this.areasUtil.withSubCategories(areas, subCategories);
    }

    /** Active areas by position, each with its sub-categories. */
    async getList(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAreasWithSubCategories[]> {
        // Shared inside a read scope (one read with `getAll`); never inside a transaction, which may have changed the areas.
        return tx
            ? this.loadList(userId, tx)
            : (await this.getAll(userId)).filter(
                  area => area.archivedAt === null,
              );
    }

    /** FR-03: the least used swatch unless one is given; placed last. Inside `outer` it joins that transaction. */
    async create(
        userId: string,
        { name, swatch }: AreasCreateRequestDto,
        outer?: IDatabaseTransactionClient,
    ): Promise<IAreasWithSubCategories> {
        const created = await this.databaseService.withTransaction(async tx => {
            const areas = await this.areasRepository.findActive(userId, tx);

            return this.areasRepository.create(
                userId,
                {
                    name,
                    swatch:
                        swatch ??
                        this.areasUtil.nextSwatch(areas.map(a => a.swatch)),
                    position: Math.max(-1, ...areas.map(a => a.position)) + 1,
                },
                tx,
            );
        }, outer);
        if (!created) {
            throw new AreasNameTakenException();
        }

        return { ...created, subCategories: [] };
    }

    /** FR-04: changes only what is given; `subCategories` replaces the whole list. */
    async update(
        userId: string,
        id: string,
        { name, swatch, position, subCategories }: AreasUpdateRequestDto,
    ): Promise<IAreasWithSubCategories> {
        try {
            return await this.databaseService.withTransaction(async tx => {
                const areas = await this.getList(userId, tx);
                const area = areas.find(candidate => candidate.id === id);
                const known = new Set(area?.subCategories.map(sub => sub.id));
                if (
                    !area ||
                    subCategories?.some(sub => sub.id && !known.has(sub.id))
                ) {
                    throw new AreasNotFoundException();
                }
                if (name !== undefined || swatch !== undefined) {
                    await this.areasRepository.update(
                        userId,
                        id,
                        { name, swatch },
                        tx,
                    );
                }
                if (position !== undefined) {
                    await this.areasRepository.setPositions(
                        userId,
                        this.areasUtil.moveTo(
                            areas.map(candidate => candidate.id),
                            id,
                            position,
                        ),
                        tx,
                    );
                }
                if (subCategories) {
                    await this.areasRepository.replaceSubCategories(
                        userId,
                        id,
                        subCategories,
                        tx,
                    );
                }
                const updated = await this.getList(userId, tx);

                return updated.find(candidate => candidate.id === id) ?? area;
            });
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new AreasNameTakenException();
            }
            throw error;
        }
    }

    /** The tasks module registers its open-task lookup at bootstrap (it depends on areas). */
    useOpenTasks(lookup: IAreasOpenTasksLookup): void {
        this.openTasks = lookup;
    }

    /** Every area of the user, archived ones included, by position, with sub-categories: names for past records. */
    async getAll(userId: string): Promise<IAreasWithSubCategories[]> {
        return this.cacheService.once(`areas:all:${userId}`, async () => {
            const areas = await this.areasRepository.findAll(userId);
            const subCategories = await this.areasRepository.findSubCategories(
                userId,
                areas.map(({ id }) => id),
            );

            return this.areasUtil.withSubCategories(areas, subCategories);
        });
    }

    /**
     * Holds the area against archiving until `tx` ends (`for key share`: blocks archive's `for update`, not renames), so a task added inside `tx` never lands in an
     * area archived meanwhile. Call before reading the area in `tx`.
     */
    async holdActive(
        userId: string,
        id: string,
        tx: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.areasRepository.lockActive(userId, id, 'key share', tx);
    }

    /**
     * A6.5 FR-01: an active area of the user without open tasks leaves the lists; its sessions stay. The row lock
     * waits for task writes holding the area (`holdActive`), so the open-task check sees them.
     */
    async archive(userId: string, id: string): Promise<void> {
        await this.databaseService.withTransaction(async tx => {
            if (
                !(await this.areasRepository.lockActive(
                    userId,
                    id,
                    'update',
                    tx,
                ))
            ) {
                throw new AreasNotFoundException();
            }
            // Fail closed: without the tasks lookup the open-task rule cannot be checked.
            if (!this.openTasks) {
                throw new Error('Open-task lookup missing');
            }
            const tasks = await this.openTasks(userId, id, tx);
            if (tasks.length > 0) {
                throw new AreasHasOpenTasksException({ tasks });
            }
            await this.areasRepository.archive(userId, id, tx);
        });
    }

    /** Starting fresh: all of the user's areas; their tasks, sessions and running timer go with them. */
    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.areasRepository.deleteAll(userId, tx);
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.areasRepository.findAllForExport(userId);
    }
}
