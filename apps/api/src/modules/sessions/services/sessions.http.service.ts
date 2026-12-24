import { Injectable } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { SessionsCreateRequestDto } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import type { SessionsListRequestDto } from '@modules/sessions/dtos/request/sessions.list.request.dto';
import type { SessionsTimerStartRequestDto } from '@modules/sessions/dtos/request/sessions.timer-start.request.dto';
import type { SessionsTimerTaskRequestDto } from '@modules/sessions/dtos/request/sessions.timer-task.request.dto';
import type {
    SessionsDto,
    SessionsTimerDto,
    SessionsTimerStopDto,
} from '@modules/sessions/dtos/sessions.dto';
import type { ISessionsTimer } from '@modules/sessions/interfaces/sessions.interface';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';

@Injectable()
export class SessionsHttpService {
    constructor(
        private readonly sessionsDomain: SessionsDomain,
        private readonly sessionsUtil: SessionsUtil,
        private readonly clockService: ClockService,
    ) {}

    private timer(timer: ISessionsTimer): IResponseReturn<SessionsTimerDto> {
        return {
            data: this.sessionsUtil.mapTimerDto(timer, this.clockService.now()),
        };
    }

    async getList(
        userId: string,
        { from, to }: SessionsListRequestDto,
    ): Promise<IResponseReturn<SessionsDto[]>> {
        const sessions = await this.sessionsDomain.getList(userId, from, to);

        return {
            data: sessions.map(session => this.sessionsUtil.mapDto(session)),
        };
    }

    async create(
        userId: string,
        body: SessionsCreateRequestDto,
    ): Promise<IResponseReturn<SessionsDto>> {
        const session = await this.sessionsDomain.create(userId, body);

        return { data: this.sessionsUtil.mapDto(session) };
    }

    async delete(userId: string, id: string): Promise<void> {
        await this.sessionsDomain.delete(userId, id);
    }

    async restore(
        userId: string,
        id: string,
    ): Promise<IResponseReturn<SessionsDto>> {
        const session = await this.sessionsDomain.restore(userId, id);

        return { data: this.sessionsUtil.mapDto(session) };
    }

    async getTimer(
        userId: string,
    ): Promise<IResponseReturn<SessionsTimerDto | null>> {
        const timer = await this.sessionsDomain.getTimer(userId);

        return timer ? this.timer(timer) : { data: null };
    }

    async startTimer(
        userId: string,
        body: SessionsTimerStartRequestDto,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.timer(await this.sessionsDomain.startTimer(userId, body));
    }

    async setTimerTask(
        userId: string,
        { taskId }: SessionsTimerTaskRequestDto,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.timer(
            await this.sessionsDomain.setTimerTask(userId, taskId),
        );
    }

    async pauseTimer(
        userId: string,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.timer(await this.sessionsDomain.pauseTimer(userId));
    }

    async resumeTimer(
        userId: string,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.timer(await this.sessionsDomain.resumeTimer(userId));
    }

    async stopTimer(
        userId: string,
    ): Promise<IResponseReturn<SessionsTimerStopDto>> {
        return {
            data: this.sessionsUtil.mapTimerStopDto(
                await this.sessionsDomain.stopTimer(userId),
            ),
        };
    }

    async performTimerAction(token: string): Promise<void> {
        await this.sessionsDomain.performTimerAction(token);
    }

    async restoreTimer(
        userId: string,
        restoreToken: string,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.timer(
            await this.sessionsDomain.restoreTimer(userId, restoreToken),
        );
    }
}
