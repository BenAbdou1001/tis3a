import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { AreasDto } from '@modules/areas/dtos/areas.dto';
import type { AreasCreateRequestDto } from '@modules/areas/dtos/request/areas.create.request.dto';
import type { AreasUpdateRequestDto } from '@modules/areas/dtos/request/areas.update.request.dto';
import { AreasUtil } from '@modules/areas/utils/areas.util';

@Injectable()
export class AreasHttpService {
    constructor(
        private readonly areasDomain: AreasDomain,
        private readonly areasUtil: AreasUtil,
    ) {}

    async getList(userId: string): Promise<IResponseReturn<AreasDto[]>> {
        const areas = await this.areasDomain.getList(userId);

        return { data: areas.map(area => this.areasUtil.mapDto(area)) };
    }

    async create(
        userId: string,
        body: AreasCreateRequestDto,
    ): Promise<IResponseReturn<AreasDto>> {
        const area = await this.areasDomain.create(userId, body);

        return { data: this.areasUtil.mapDto(area) };
    }

    async update(
        userId: string,
        id: string,
        body: AreasUpdateRequestDto,
    ): Promise<IResponseReturn<AreasDto>> {
        const area = await this.areasDomain.update(userId, id, body);

        return { data: this.areasUtil.mapDto(area) };
    }

    async archive(userId: string, id: string): Promise<void> {
        await this.areasDomain.archive(userId, id);
    }
}
