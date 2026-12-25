import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { AppUser } from '@app/decorators/app.decorator';
import {
    ApiNoContentResponse,
    ApiSuccessResponse,
} from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body, Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { ClosesSchema } from '@modules/closes/dtos/closes.dto';
import type { ClosesDto } from '@modules/closes/dtos/closes.dto';
import { ClosesCreateRequestSchema } from '@modules/closes/dtos/request/closes.create.request.dto';
import type { ClosesCreateRequestDto } from '@modules/closes/dtos/request/closes.create.request.dto';
import { ClosesDateRequestSchema } from '@modules/closes/dtos/request/closes.date.request.dto';
import type { ClosesDateRequestDto } from '@modules/closes/dtos/request/closes.date.request.dto';
import { ClosesIdRequestSchema } from '@modules/closes/dtos/request/closes.id.request.dto';
import type { ClosesIdRequestDto } from '@modules/closes/dtos/request/closes.id.request.dto';
import { ClosesShareRequestSchema } from '@modules/closes/dtos/request/closes.share.request.dto';
import type { ClosesShareRequestDto } from '@modules/closes/dtos/request/closes.share.request.dto';
import { ClosesShareResponseSchema } from '@modules/closes/dtos/response/closes.share.response.dto';
import type { ClosesShareResponseDto } from '@modules/closes/dtos/response/closes.share.response.dto';
import { ClosesPreviewResponseSchema } from '@modules/closes/dtos/response/closes.preview.response.dto';
import type { ClosesPreviewResponseDto } from '@modules/closes/dtos/response/closes.preview.response.dto';
import { ClosesHttpService } from '@modules/closes/services/closes.http.service';

@Controller({ version: '1', path: '/closes' })
export class ClosesUserController {
    constructor(private readonly closesHttpService: ClosesHttpService) {}

    @Get('/preview/:date')
    @ApiSuccessResponse(
        "What the day's close shows, from its Isha to the next day's Isha",
        ClosesPreviewResponseSchema,
        200,
    )
    async preview(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: ClosesDateRequestSchema })
        params: ClosesDateRequestDto,
    ): Promise<IResponseReturn<ClosesPreviewResponseDto>> {
        return this.closesHttpService.preview(user.id, params.date);
    }

    @Post('/create')
    @ApiSuccessResponse(
        "Close the day, once; it locks at the next day's Isha",
        ClosesSchema,
        201,
    )
    async create(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: ClosesCreateRequestSchema })
        body: ClosesCreateRequestDto,
    ): Promise<IResponseReturn<ClosesDto>> {
        return this.closesHttpService.create(user.id, body);
    }

    @Post('/undo/:id')
    @HttpCode(204)
    @ApiNoContentResponse('Undo a close before it locks', 204)
    async undo(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: ClosesIdRequestSchema })
        params: ClosesIdRequestDto,
    ): Promise<void> {
        return this.closesHttpService.undo(user.id, params.id);
    }

    @Post('/share/:id')
    @HttpCode(200)
    @ApiSuccessResponse(
        "Render the close's day card (story or post) and sign a 15-minute link; pending after 2 s, poll by sending it again",
        ClosesShareResponseSchema,
        200,
    )
    async share(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: ClosesIdRequestSchema })
        params: ClosesIdRequestDto,
        @Body({ schema: ClosesShareRequestSchema })
        body: ClosesShareRequestDto,
    ): Promise<IResponseReturn<ClosesShareResponseDto>> {
        return this.closesHttpService.share(user.id, params.id, body);
    }
}
