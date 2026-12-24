import { Injectable } from '@nestjs/common';
import type { Block } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import type { DaypartsDto } from '@modules/dayparts/dtos/dayparts.dto';
import type { DaypartsUpdateRequestDto } from '@modules/dayparts/dtos/request/dayparts.update.request.dto';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';

@Injectable()
export class DaypartsHttpService {
    constructor(
        private readonly daypartsDomain: DaypartsDomain,
        private readonly daypartsUtil: DaypartsUtil,
    ) {}

    async update(
        userId: string,
        block: Block,
        { date, parts }: DaypartsUpdateRequestDto,
    ): Promise<IResponseReturn<DaypartsDto>> {
        const saved = await this.daypartsDomain.update(
            userId,
            block,
            parts,
            date,
        );

        return { data: this.daypartsUtil.mapDto(saved) };
    }

    async delete(userId: string, block: Block, date?: string): Promise<void> {
        await this.daypartsDomain.delete(userId, block, date);
    }
}
