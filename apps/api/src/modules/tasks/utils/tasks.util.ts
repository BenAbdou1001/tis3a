import { Injectable } from '@nestjs/common';
import type { TaskState } from '@tis3a/contracts';
import type { TasksDto } from '@modules/tasks/dtos/tasks.dto';
import type {
    ITasks,
    ITasksWithState,
} from '@modules/tasks/interfaces/tasks.interface';

@Injectable()
export class TasksUtil {
    /**
     * Domain rule, first match wins: done → parked → in progress → pending. `areaPoints` is the area's points in this
     * week's plan, `undefined` without a plan (then nothing is parked).
     */
    state(
        task: Pick<ITasks, 'doneAt'>,
        areaPoints: number | undefined,
        sessions: number,
    ): TaskState {
        if (task.doneAt) {
            return 'done';
        }
        if (areaPoints === 0) {
            return 'parked';
        }

        return sessions > 0 ? 'in_progress' : 'pending';
    }

    /** Domain rule "next task": open tasks of the area, goal tasks first, then the oldest `thisWeek` task. */
    nextTask(areaId: string, tasks: ITasksWithState[]): ITasksWithState | null {
        return (
            tasks
                .filter(
                    task =>
                        task.areaId === areaId &&
                        task.doneAt === null &&
                        (task.isGoal || task.thisWeek),
                )
                .toSorted(
                    (a, b) =>
                        Number(b.isGoal) - Number(a.isGoal) ||
                        a.createdAt.getTime() - b.createdAt.getTime(),
                )[0] ?? null
        );
    }

    mapDto(task: ITasksWithState): TasksDto {
        return {
            id: task.id,
            title: task.title,
            notes: task.notes,
            areaId: task.areaId,
            subCategoryId: task.subCategoryId,
            thisWeek: task.thisWeek,
            isGoal: task.isGoal,
            doneAt: task.doneAt?.toISOString() ?? null,
            state: task.state,
        };
    }
}
