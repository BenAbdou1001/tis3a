import { Injectable } from '@nestjs/common';
import type { ReminderSettingsDto, VapidKeyDto } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import type { RemindersSettingsUpdateRequestDto } from '@modules/reminders/dtos/request/reminders.settings-update.request.dto';
import type { RemindersSubscribeRequestDto } from '@modules/reminders/dtos/request/reminders.subscribe.request.dto';
import type { RemindersUnsubscribeRequestDto } from '@modules/reminders/dtos/request/reminders.unsubscribe.request.dto';
import { RemindersUtil } from '@modules/reminders/utils/reminders.util';

@Injectable()
export class RemindersHttpService {
    constructor(
        private readonly remindersDomain: RemindersDomain,
        private readonly remindersUtil: RemindersUtil,
    ) {}

    async getSettings(
        userId: string,
    ): Promise<IResponseReturn<ReminderSettingsDto>> {
        const row = await this.remindersDomain.getSettings(userId);

        return { data: this.remindersUtil.mapSettings(row) };
    }

    async updateSettings(
        userId: string,
        body: RemindersSettingsUpdateRequestDto,
    ): Promise<IResponseReturn<ReminderSettingsDto>> {
        const row = await this.remindersDomain.updateSettings(
            userId,
            this.remindersUtil.toSettingsChange(body),
        );

        return { data: this.remindersUtil.mapSettings(row) };
    }

    async subscribe(
        userId: string,
        body: RemindersSubscribeRequestDto,
        userAgent: string | undefined,
    ): Promise<void> {
        await this.remindersDomain.subscribe(
            userId,
            this.remindersUtil.toSubscriptionInput(body, userAgent),
        );
    }

    async unsubscribe(
        userId: string,
        { endpoint }: RemindersUnsubscribeRequestDto,
    ): Promise<void> {
        await this.remindersDomain.unsubscribe(userId, endpoint);
    }

    getVapidKey(): IResponseReturn<VapidKeyDto> {
        return {
            data: { publicKey: this.remindersDomain.getVapidPublicKey() },
        };
    }
}
