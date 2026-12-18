import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { SessionsCreateRequestDto } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import type { SessionsListRequestDto } from '@modules/sessions/dtos/request/sessions.list.request.dto';
import type { SessionsDto } from '@modules/sessions/dtos/sessions.dto';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';

@Injectable()
export class SessionsHttpService {
    constructor(
        private readonly sessionsDomain: SessionsDomain,
        private readonly sessionsUtil: SessionsUtil,
    ) {}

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
}
