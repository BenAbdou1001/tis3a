import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { TasksCreateRequestDto } from '@modules/tasks/dtos/request/tasks.create.request.dto';
import type { TasksListRequestDto } from '@modules/tasks/dtos/request/tasks.list.request.dto';
import type { TasksUpdateRequestDto } from '@modules/tasks/dtos/request/tasks.update.request.dto';
import type { TasksDto } from '@modules/tasks/dtos/tasks.dto';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Injectable()
export class TasksHttpService {
    constructor(
        private readonly tasksDomain: TasksDomain,
        private readonly tasksUtil: TasksUtil,
    ) {}

    async getList(
        userId: string,
        query: TasksListRequestDto,
    ): Promise<IResponseReturn<TasksDto[]>> {
        const tasks = await this.tasksDomain.getList(userId, query);

        return { data: tasks.map(task => this.tasksUtil.mapDto(task)) };
    }

    async create(
        userId: string,
        body: TasksCreateRequestDto,
    ): Promise<IResponseReturn<TasksDto>> {
        const task = await this.tasksDomain.create(userId, body);

        return { data: this.tasksUtil.mapDto(task) };
    }

    async update(
        userId: string,
        id: string,
        body: TasksUpdateRequestDto,
    ): Promise<IResponseReturn<TasksDto>> {
        const task = await this.tasksDomain.update(userId, id, body);

        return { data: this.tasksUtil.mapDto(task) };
    }

    async delete(userId: string, id: string): Promise<void> {
        await this.tasksDomain.delete(userId, id);
    }
}
