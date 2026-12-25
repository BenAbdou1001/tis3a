import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { ClosesDomain } from '@modules/closes/domains/closes.domain';
import { ClosesShareDomain } from '@modules/closes/domains/closes.share.domain';
import type { ClosesShareRequestDto } from '@modules/closes/dtos/request/closes.share.request.dto';
import type { ClosesShareResponseDto } from '@modules/closes/dtos/response/closes.share.response.dto';
import type { ClosesDto } from '@modules/closes/dtos/closes.dto';
import type { ClosesCreateRequestDto } from '@modules/closes/dtos/request/closes.create.request.dto';
import type { ClosesPreviewResponseDto } from '@modules/closes/dtos/response/closes.preview.response.dto';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import { DaysUtil } from '@modules/days/utils/days.util';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Injectable()
export class ClosesHttpService {
    constructor(
        private readonly closesDomain: ClosesDomain,
        private readonly closesShareDomain: ClosesShareDomain,
        private readonly closesUtil: ClosesUtil,
        private readonly daysUtil: DaysUtil,
        private readonly habitsUtil: HabitsUtil,
        private readonly tasksUtil: TasksUtil,
    ) {}

    async preview(
        userId: string,
        date: string,
    ): Promise<IResponseReturn<ClosesPreviewResponseDto>> {
        const preview = await this.closesDomain.preview(userId, date);
        const task = preview.tomorrow?.task;

        return {
            data: this.closesUtil.mapPreviewDto(preview, {
                prayers: this.daysUtil.mapDto(preview.day).prayers,
                habits: preview.habits.map(habit =>
                    this.habitsUtil.mapDto(habit),
                ),
                unfinishedTasks: preview.unfinishedTasks.map(unfinished =>
                    this.tasksUtil.mapDto(unfinished),
                ),
                tomorrowTask: task ? this.tasksUtil.mapDto(task) : null,
            }),
        };
    }

    async create(
        userId: string,
        body: ClosesCreateRequestDto,
    ): Promise<IResponseReturn<ClosesDto>> {
        return {
            data: this.closesUtil.mapDto(
                await this.closesDomain.create(userId, body),
            ),
        };
    }

    async undo(userId: string, id: string): Promise<void> {
        await this.closesDomain.undo(userId, id);
    }

    async share(
        userId: string,
        id: string,
        { format }: ClosesShareRequestDto,
    ): Promise<IResponseReturn<ClosesShareResponseDto>> {
        return {
            data: this.closesUtil.mapShareDto(
                await this.closesShareDomain.share(
                    userId,
                    { closeId: id },
                    format,
                ),
            ),
        };
    }

    async image(token: string): Promise<Buffer> {
        return this.closesShareDomain.image(token);
    }
}
