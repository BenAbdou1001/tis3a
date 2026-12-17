import { Injectable } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { TasksCreateRequestDto } from '@modules/tasks/dtos/request/tasks.create.request.dto';
import type { TasksUpdateRequestDto } from '@modules/tasks/dtos/request/tasks.update.request.dto';
import { TasksAreaMismatchException } from '@modules/tasks/exceptions/tasks.area-mismatch.exception';
import { TasksNotFoundException } from '@modules/tasks/exceptions/tasks.not-found.exception';
import type {
    ITasks,
    ITasksFilter,
    ITasksWithState,
} from '@modules/tasks/interfaces/tasks.interface';
import { TasksRepository } from '@modules/tasks/repositories/tasks.repository';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Injectable()
export class TasksDomain {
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

    private withState(task: ITasks): ITasksWithState {
        // shortcut: no plans (A2.3) or sessions (A2.5) yet, so nothing is parked or in progress; wire both in there.
        return { ...task, state: this.tasksUtil.state(task, undefined, 0) };
    }

    /** FR-02: the user's tasks matching the filters, oldest first, each with its derived state. */
    async getList(
        userId: string,
        filter: ITasksFilter,
    ): Promise<ITasksWithState[]> {
        const tasks = await this.tasksRepository.findMany(userId, filter);

        return tasks.map(task => this.withState(task));
    }

    /** FR-03: the area must be an active one of the user, the sub-category one of that area. */
    async create(
        userId: string,
        {
            notes,
            subCategoryId,
            thisWeek,
            isGoal,
            ...rest
        }: TasksCreateRequestDto,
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
        });

        return this.withState(task);
    }

    /** FR-04: changes only what is given; a new area without a sub-category clears it; `done` sets or clears `doneAt`. */
    async update(
        userId: string,
        id: string,
        { done, notes, ...changes }: TasksUpdateRequestDto,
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
            if (
                changes.areaId !== undefined ||
                changes.subCategoryId !== undefined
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
        });
        if (!task) {
            throw new TasksNotFoundException();
        }

        return this.withState(task);
    }

    /** FR-05: sessions keep their time and goal links go with the task, through their foreign keys. */
    async delete(userId: string, id: string): Promise<void> {
        if (!(await this.tasksRepository.delete(userId, id))) {
            throw new TasksNotFoundException();
        }
    }
}
