import { Controller, Get, Put } from '@nestjs/common';
import type { BlockSettingDto } from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { BlocksSettingsUpdateRequestSchema } from '@modules/blocks/dtos/request/blocks.settings-update.request.dto';
import type { BlocksSettingsUpdateRequestDto } from '@modules/blocks/dtos/request/blocks.settings-update.request.dto';
import { BlocksSettingsResponseSchema } from '@modules/blocks/dtos/response/blocks.settings.response.dto';
import { BlocksHttpService } from '@modules/blocks/services/blocks.http.service';

@Controller({ version: '1', path: '/blocks' })
export class BlocksUserController {
    constructor(private readonly blocksHttpService: BlocksHttpService) {}

    @Get('/settings')
    @ApiSuccessResponse(
        'The Focus / Rest type of the ten blocks, in day order',
        BlocksSettingsResponseSchema,
        200,
    )
    async getSettings(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<BlockSettingDto[]>> {
        return this.blocksHttpService.getSettings(user.id);
    }

    @Put('/settings')
    @ApiSuccessResponse(
        'Set the Focus / Rest type of all ten blocks, from today',
        BlocksSettingsResponseSchema,
        200,
    )
    async saveSettings(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: BlocksSettingsUpdateRequestSchema })
        body: BlocksSettingsUpdateRequestDto,
    ): Promise<IResponseReturn<BlockSettingDto[]>> {
        return this.blocksHttpService.saveSettings(user.id, body);
    }
}
