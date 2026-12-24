import {
    Controller,
    Get,
    HttpCode,
    Post,
    Res,
    StreamableFile,
} from '@nestjs/common';
import { ApiProduces, ApiResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiNoContentResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body, Query } from '@common/request/decorators/request.decorator';
import { AccountExportThrottle } from '@modules/account/constants/account.constant';
import { AccountDeleteRequestSchema } from '@modules/account/dtos/request/account.delete.request.dto';
import type { AccountDeleteRequestDto } from '@modules/account/dtos/request/account.delete.request.dto';
import { AccountExportRequestSchema } from '@modules/account/dtos/request/account.export.request.dto';
import type { AccountExportRequestDto } from '@modules/account/dtos/request/account.export.request.dto';
import type { IAccountCookieWriter } from '@modules/account/interfaces/account.interface';
import { AccountHttpService } from '@modules/account/services/account.http.service';

@Controller({ version: '1', path: '/account' })
export class AccountUserController {
    constructor(private readonly accountHttpService: AccountHttpService) {}

    @Get('/export')
    @Throttle(AccountExportThrottle)
    @ApiProduces('application/json', 'application/zip')
    @ApiResponse({
        status: 200,
        description:
            'Every row the user owns, as one JSON file or a zip of one CSV per table; 3 per hour',
    })
    async export(
        @AppUser() user: IAppRequestUser,
        @Query({ schema: AccountExportRequestSchema })
        query: AccountExportRequestDto,
    ): Promise<StreamableFile> {
        return this.accountHttpService.export(user.id, query);
    }

    @Post('/start-fresh')
    @HttpCode(204)
    @ApiNoContentResponse(
        'Delete all the user made and ask onboarding again; account and settings stay; wrong phrase: 422 account.confirmationMismatch',
        204,
    )
    async startFresh(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: AccountDeleteRequestSchema })
        body: AccountDeleteRequestDto,
    ): Promise<void> {
        return this.accountHttpService.startFresh(user.id, body);
    }

    @Post('/delete')
    @HttpCode(204)
    @ApiNoContentResponse(
        'Delete the account and every owned row, clear cookies; wrong phrase: 422 account.confirmationMismatch',
        204,
    )
    async delete(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: AccountDeleteRequestSchema })
        body: AccountDeleteRequestDto,
        @Res({ passthrough: true }) response: IAccountCookieWriter,
    ): Promise<void> {
        return this.accountHttpService.delete(user.id, body, response);
    }
}
