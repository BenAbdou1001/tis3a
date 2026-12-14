import { Injectable } from '@nestjs/common';
import type { BlockSettingDto } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import type { BlocksSettingsUpdateRequestDto } from '@modules/blocks/dtos/request/blocks.settings-update.request.dto';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';

@Injectable()
export class BlocksHttpService {
    constructor(
        private readonly blocksDomain: BlocksDomain,
        private readonly blocksUtil: BlocksUtil,
    ) {}

    async getSettings(
        userId: string,
    ): Promise<IResponseReturn<BlockSettingDto[]>> {
        const rows = await this.blocksDomain.getSettings(userId);

        return { data: this.blocksUtil.mapDtos(rows) };
    }

    async saveSettings(
        userId: string,
        { blocks }: BlocksSettingsUpdateRequestDto,
    ): Promise<IResponseReturn<BlockSettingDto[]>> {
        const rows = await this.blocksDomain.saveSettings(userId, blocks);

        return { data: this.blocksUtil.mapDtos(rows) };
    }
}
