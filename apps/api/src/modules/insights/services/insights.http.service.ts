import { Injectable } from '@nestjs/common';
import type { InsightsDto } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { InsightsDomain } from '@modules/insights/domains/insights.domain';
import type { InsightsGetRequestDto } from '@modules/insights/dtos/request/insights.get.request.dto';
import { InsightsUtil } from '@modules/insights/utils/insights.util';

@Injectable()
export class InsightsHttpService {
    constructor(
        private readonly insightsDomain: InsightsDomain,
        private readonly insightsUtil: InsightsUtil,
    ) {}

    async get(
        userId: string,
        { from, to }: InsightsGetRequestDto,
    ): Promise<IResponseReturn<InsightsDto>> {
        const source = await this.insightsDomain.getInsights(userId, from, to);

        return { data: this.insightsUtil.mapDto(source) };
    }
}
