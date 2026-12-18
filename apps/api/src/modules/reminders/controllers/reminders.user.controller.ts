import {
    Controller,
    Delete,
    Get,
    Headers,
    HttpCode,
    Post,
    Put,
} from '@nestjs/common';
import type {
    ReminderDueDto,
    ReminderSettingsDto,
    VapidKeyDto,
} from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import {
    ApiNoContentResponse,
    ApiSuccessResponse,
} from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { RemindersSettingsUpdateRequestSchema } from '@modules/reminders/dtos/request/reminders.settings-update.request.dto';
import type { RemindersSettingsUpdateRequestDto } from '@modules/reminders/dtos/request/reminders.settings-update.request.dto';
import { RemindersSubscribeRequestSchema } from '@modules/reminders/dtos/request/reminders.subscribe.request.dto';
import type { RemindersSubscribeRequestDto } from '@modules/reminders/dtos/request/reminders.subscribe.request.dto';
import { RemindersUnsubscribeRequestSchema } from '@modules/reminders/dtos/request/reminders.unsubscribe.request.dto';
import type { RemindersUnsubscribeRequestDto } from '@modules/reminders/dtos/request/reminders.unsubscribe.request.dto';
import { RemindersDueResponseSchema } from '@modules/reminders/dtos/response/reminders.due.response.dto';
import { RemindersSettingsResponseSchema } from '@modules/reminders/dtos/response/reminders.settings.response.dto';
import { RemindersVapidKeyResponseSchema } from '@modules/reminders/dtos/response/reminders.vapid-key.response.dto';
import { RemindersHttpService } from '@modules/reminders/services/reminders.http.service';

@Controller({ version: '1', path: '/reminders' })
export class RemindersUserController {
    constructor(private readonly remindersHttpService: RemindersHttpService) {}

    @Get('/settings')
    @ApiSuccessResponse(
        'Reminder settings: on or off, which prayers, how early',
        RemindersSettingsResponseSchema,
        200,
    )
    async getSettings(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<ReminderSettingsDto>> {
        return this.remindersHttpService.getSettings(user.id);
    }

    @Put('/settings')
    @ApiSuccessResponse(
        'Change the reminder settings; omitted keys stay as they are',
        RemindersSettingsResponseSchema,
        200,
    )
    async updateSettings(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: RemindersSettingsUpdateRequestSchema })
        body: RemindersSettingsUpdateRequestDto,
    ): Promise<IResponseReturn<ReminderSettingsDto>> {
        return this.remindersHttpService.updateSettings(user.id, body);
    }

    @Post('/subscriptions')
    @HttpCode(204)
    @ApiNoContentResponse(
        'Register a web push subscription or an Expo token; repeating it keeps one row',
        204,
    )
    async subscribe(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: RemindersSubscribeRequestSchema })
        body: RemindersSubscribeRequestDto,
        @Headers('user-agent') userAgent: string | undefined,
    ): Promise<void> {
        return this.remindersHttpService.subscribe(user.id, body, userAgent);
    }

    @Delete('/subscriptions')
    @HttpCode(204)
    @ApiNoContentResponse(
        'Unregister one of your own devices by endpoint or token',
        204,
    )
    async unsubscribe(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: RemindersUnsubscribeRequestSchema })
        body: RemindersUnsubscribeRequestDto,
    ): Promise<void> {
        return this.remindersHttpService.unsubscribe(user.id, body);
    }

    @Get('/vapid-key')
    @ApiSuccessResponse(
        'The public key a browser subscribes to Web Push with',
        RemindersVapidKeyResponseSchema,
        200,
    )
    getVapidKey(): IResponseReturn<VapidKeyDto> {
        return this.remindersHttpService.getVapidKey();
    }

    @Post('/mute-today')
    @HttpCode(200)
    @ApiSuccessResponse(
        'Mute every reminder until the next Fajr; that Fajr is reminded',
        RemindersSettingsResponseSchema,
        200,
    )
    async muteToday(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<ReminderSettingsDto>> {
        return this.remindersHttpService.muteToday(user.id);
    }

    @Delete('/mute-today')
    @ApiSuccessResponse(
        'Unmute: the reminders not yet sent go out again',
        RemindersSettingsResponseSchema,
        200,
    )
    async unmute(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<ReminderSettingsDto>> {
        return this.remindersHttpService.unmute(user.id);
    }

    @Get('/due')
    @ApiSuccessResponse(
        'The prayer whose reminder time has come, for the in-app banner; null when none is due',
        RemindersDueResponseSchema,
        200,
    )
    async getDue(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<ReminderDueDto | null>> {
        return this.remindersHttpService.getDue(user.id);
    }
}
