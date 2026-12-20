import { Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import { AppUser } from '@app/decorators/app.decorator';
import {
    ApiNoContentResponse,
    ApiSuccessResponse,
} from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body, Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { AreasSchema } from '@modules/areas/dtos/areas.dto';
import type { AreasDto } from '@modules/areas/dtos/areas.dto';
import { AreasCreateRequestSchema } from '@modules/areas/dtos/request/areas.create.request.dto';
import type { AreasCreateRequestDto } from '@modules/areas/dtos/request/areas.create.request.dto';
import { AreasIdRequestSchema } from '@modules/areas/dtos/request/areas.id.request.dto';
import type { AreasIdRequestDto } from '@modules/areas/dtos/request/areas.id.request.dto';
import { AreasUpdateRequestSchema } from '@modules/areas/dtos/request/areas.update.request.dto';
import type { AreasUpdateRequestDto } from '@modules/areas/dtos/request/areas.update.request.dto';
import { AreasListResponseSchema } from '@modules/areas/dtos/response/areas.list.response.dto';
import { AreasHttpService } from '@modules/areas/services/areas.http.service';

@Controller({ version: '1', path: '/areas' })
export class AreasUserController {
    constructor(private readonly areasHttpService: AreasHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        'Active areas by position, with their sub-categories',
        AreasListResponseSchema,
        200,
    )
    async list(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<AreasDto[]>> {
        return this.areasHttpService.getList(user.id);
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Create an area, last in the list, with the least used swatch unless one is given',
        AreasSchema,
        201,
    )
    async create(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: AreasCreateRequestSchema }) body: AreasCreateRequestDto,
    ): Promise<IResponseReturn<AreasDto>> {
        return this.areasHttpService.create(user.id, body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse(
        'Rename, recolor or move an area, or replace its sub-categories',
        AreasSchema,
        200,
    )
    async update(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: AreasIdRequestSchema }) params: AreasIdRequestDto,
        @Body({ schema: AreasUpdateRequestSchema }) body: AreasUpdateRequestDto,
    ): Promise<IResponseReturn<AreasDto>> {
        return this.areasHttpService.update(user.id, params.id, body);
    }

    @Post('/archive/:id')
    @HttpCode(204)
    @ApiNoContentResponse(
        'Archive an area without open tasks; its sessions stay for Insights',
        204,
    )
    async archive(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: AreasIdRequestSchema }) params: AreasIdRequestDto,
    ): Promise<void> {
        return this.areasHttpService.archive(user.id, params.id);
    }
}
