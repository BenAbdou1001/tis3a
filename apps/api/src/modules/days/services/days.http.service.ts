import { Injectable } from '@nestjs/common';
import type { DayDto } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { DaysDomain } from '@modules/days/domains/days.domain';
import type { DaysGetRequestDto } from '@modules/days/dtos/request/days.get.request.dto';
import type { DaysRangeRequestDto } from '@modules/days/dtos/request/days.range.request.dto';
import { DaysUtil } from '@modules/days/utils/days.util';

@Injectable()
export class DaysHttpService {
    constructor(
        private readonly daysDomain: DaysDomain,
        private readonly daysUtil: DaysUtil,
    ) {}

    async get(
        userId: string,
        { date }: DaysGetRequestDto,
    ): Promise<IResponseReturn<DayDto>> {
        const day = await this.daysDomain.dayFor(userId, date);

        return { data: this.daysUtil.mapDto(day) };
    }

    async range(
        userId: string,
        { from, to }: DaysRangeRequestDto,
    ): Promise<IResponseReturn<DayDto[]>> {
        const days = await this.daysDomain.rangeFor(userId, from, to);

        return { data: days.map(day => this.daysUtil.mapDto(day)) };
    }
}
