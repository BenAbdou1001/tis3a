import { Injectable } from '@nestjs/common';
import type { OnApplicationBootstrap } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { TasksCreateRequestDto } from '@modules/tasks/dtos/request/tasks.create.request.dto';
import type { TasksUpdateRequestDto } from '@modules/tasks/dtos/request/tasks.update.request.dto';
import { TasksAreaMismatchException } from '@modules/tasks/exceptions/tasks.area-mismatch.exception';
import { TasksNotFoundException } from '@modules/tasks/exceptions/tasks.not-found.exception';
import type {
    ITasks,
    ITasksAreaPointsLookup,
    ITasksFilter,
    ITasksSessionCountsLookup,
    ITasksWithState,
} from '@modules/tasks/interfaces/tasks.interface';
import { TasksRepository } from '@modules/tasks/repositories/tasks.repository';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Injectable()
export class TasksDomain implements OnApplicationBootstrap {
    private areaPoints?: ITasksAreaPointsLookup;
    private sessionCounts?: ITasksSessionCountsLookup;

    constructor(
        private readonly tasksRepository: TasksRepository,
        private readonly tasksUtil: TasksUtil,
        private readonly areasDomain: AreasDomain,
        private readonly databaseService: DatabaseService,
        private readonly clockService: ClockService,
    ) {}

    private async checkArea(
        userId: string,
        areaId: string,
        subCategoryId: string | null,
        tx: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.areasDomain.holdActive(userId, areaId, tx);
        const areas = await this.areasDomain.getList(userId, tx);
        const area = areas.find(candidate => candidate.id === areaId);
        if (!area) {
            throw new TasksNotFoundException();
        }
        if (
            subCategoryId &&
            !area.subCategories.some(sub => sub.id === subCategoryId)
        ) {
            const known = areas.some(other =>
                other.subCategories.some(sub => sub.id === subCategoryId),
            );
            throw known
                ? new TasksAreaMismatchException()
                : new TasksNotFoundException();
        }
    }

    /** Inside an outer transaction the caller re-reads the states, so the plan and session lookups are skipped. */
    private async withStates(
        userId: string,
        tasks: ITasks[],
        outer?: IDatabaseTransactionClient,
    ): Promise<ITasksWithState[]> {
        const [points, sessions] = outer
            ? []
            : await Promise.all([
                  this.areaPoints?.(userId),
                  this.sessionCounts?.(
                      userId,
                      tasks.map(task => task.id),
                  ),
              ]);

        return tasks.map(task => ({
            ...task,
            state: this.tasksUtil.state(
                task,
                points && (points.get(task.areaId) ?? 0),
                sessions?.get(task.id) ?? 0,
            ),
        }));
    }

    private async withState(
        userId: string,
        task: ITasks,
        outer?: IDatabaseTransactionClient,
    ): Promise<ITasksWithState> {
        const [withState] = await this.withStates(userId, [task], outer);

        return withState as ITasksWithState;
    }

    /** Areas reads an area's open tasks before archiving it, without importing this module. */
    onApplicationBootstrap(): void {
        this.areasDomain.useOpenTasks(async (userId, areaId, tx) =>
            (
                await this.tasksRepository.findMany(
                    userId,
                    { areaId, open: true },
                    tx,
                )
            ).map(({ id, title }) => ({ id, title })),
        );
    }

    /**
     * The plans module registers the points of the current week's plan at bootstrap (it depends on tasks, so tasks
     * never imports it). Without a lookup or a plan nothing is parked.
     */
    useAreaPoints(lookup: ITasksAreaPointsLookup): void {
        this.areaPoints = lookup;
    }

    /** The sessions module registers its counts at bootstrap (it depends on tasks). Without it nothing is in progress. */
    useSessionCounts(lookup: ITasksSessionCountsLookup): void {
        this.sessionCounts = lookup;
    }

    /** FR-02: the user's tasks matching the filters, oldest first, each with its derived state. Joins `outer` when given. */
    async getList(
        userId: string,
        filter: ITasksFilter,
        outer?: IDatabaseTransactionClient,
    ): Promise<ITasksWithState[]> {
        const tasks = await this.tasksRepository.findMany(
            userId,
            filter,
            outer,
        );

        return this.withStates(userId, tasks, outer);
    }

    /** FR-03: the area must be an active one of the user, the sub-category one of that area. Joins `outer` when given. */
    async create(
        userId: string,
        {
            notes,
            subCategoryId,
            thisWeek,
            isGoal,
            ...rest
        }: TasksCreateRequestDto,
        outer?: IDatabaseTransactionClient,
    ): Promise<ITasksWithState> {
        const task = await this.databaseService.withTransaction(async tx => {
            await this.checkArea(
                userId,
                rest.areaId,
                subCategoryId ?? null,
                tx,
            );

            return this.tasksRepository.create(
                userId,
                {
                    ...rest,
                    notes: notes || null,
                    subCategoryId: subCategoryId ?? null,
                    thisWeek: thisWeek ?? false,
                    isGoal: isGoal ?? false,
                },
                tx,
            );
        }, outer);

        return this.withState(userId, task, outer);
    }

    /**
     * FR-04: changes only what is given; a new area without a sub-category clears it; `done` sets or clears `doneAt`.
     * Joins `outer` when given.
     */
    async update(
        userId: string,
        id: string,
        { done, notes, ...changes }: TasksUpdateRequestDto,
        outer?: IDatabaseTransactionClient,
    ): Promise<ITasksWithState> {
        const task = await this.databaseService.withTransaction(async tx => {
            const current = await this.tasksRepository.findOneById(
                userId,
                id,
                tx,
            );
            if (!current) {
                throw new TasksNotFoundException();
            }
            const areaId = changes.areaId ?? current.areaId;
            const subCategoryId =
                changes.subCategoryId !== undefined
                    ? changes.subCategoryId
                    : areaId === current.areaId
                      ? current.subCategoryId
                      : null;
            // Reopening counts as adding an open task: the area must still be active (A6.5).
            const reopens = done === false && current.doneAt !== null;
            if (
                changes.areaId !== undefined ||
                changes.subCategoryId !== undefined ||
                reopens
            ) {
                await this.checkArea(userId, areaId, subCategoryId, tx);
            }

            return this.tasksRepository.update(
                userId,
                id,
                {
                    ...changes,
                    subCategoryId,
                    ...(notes !== undefined && { notes: notes || null }),
                    ...(done !== undefined && {
                        doneAt: done
                            ? (current.doneAt ?? this.clockService.now())
                            : null,
                    }),
                },
                tx,
            );
        }, outer);
        if (!task) {
            throw new TasksNotFoundException();
        }

        return this.withState(userId, task, outer);
    }

    /** FR-05: sessions keep their time and goal links go with the task, through their foreign keys. */
    async delete(userId: string, id: string): Promise<void> {
        if (!(await this.tasksRepository.delete(userId, id))) {
            throw new TasksNotFoundException();
        }
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.tasksRepository.findAllForExport(userId);
    }
}
