import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import type { IPrayerWeekCalendar } from '@common/prayer/interfaces/prayer.interface';
import { calendarOf } from '@common/prayer/utils/prayer.week.util';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localMinute } from '@common/clock/utils/clock.util';
import { PrayerService } from '@common/prayer/services/prayer.service';
import type { ClosesCreateRequestDto } from '@modules/closes/dtos/request/closes.create.request.dto';
import { ClosesAlreadyClosedException } from '@modules/closes/exceptions/closes.already-closed.exception';
import { ClosesLockedException } from '@modules/closes/exceptions/closes.locked.exception';
import { ClosesNotFoundException } from '@modules/closes/exceptions/closes.not-found.exception';
import { ClosesTooEarlyException } from '@modules/closes/exceptions/closes.too-early.exception';
import type {
    ICloses,
    IClosesPreview,
} from '@modules/closes/interfaces/closes.interface';
import { ClosesRepository } from '@modules/closes/repositories/closes.repository';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import type { IDay } from '@modules/days/interfaces/days.interface';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import { UsersDomain } from '@modules/users/domains/users.domain';

const DayMinutes = 1440;

@Injectable()
export class ClosesDomain {
    constructor(
        private readonly closesRepository: ClosesRepository,
        private readonly closesUtil: ClosesUtil,
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly sessionsDomain: SessionsDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly habitsDomain: HabitsDomain,
        private readonly plansDomain: PlansDomain,
        private readonly plansUtil: PlansUtil,
        private readonly tasksUtil: TasksUtil,
        private readonly prayerService: PrayerService,
        private readonly clockService: ClockService,
    ) {}

    /** A day can be closed from its Isha to the next day's Isha: before is too early, after is locked. */
    private async window(
        userId: string,
        date: string,
    ): Promise<{ day: IDay; next: IDay; now: Date }> {
        const [day, next] = await this.daysDomain.rangeFor(
            userId,
            date,
            this.plansUtil.addDays(date, 1),
        );
        const now = this.clockService.now();
        if (now < day.times.instants.isha) {
            throw new ClosesTooEarlyException();
        }
        if (now >= next.times.instants.isha) {
            throw new ClosesLockedException();
        }

        return { day, next, now };
    }

    /** The first session the plan places on `next` (arrange) with its area's next task, else its first focus block. */
    private async tomorrow(
        userId: string,
        next: IDay,
        calendar: IPrayerWeekCalendar,
        openTasks: ITasksWithState[],
    ): Promise<IClosesPreview['tomorrow']> {
        const focus = next.blocks.filter(
            candidate => candidate.type === 'focus' && candidate.exists,
        );
        const weekStart = this.prayerService.weekOf(next.date, calendar).start;
        const plan = await this.plansDomain.getOne(userId, weekStart);
        const owners =
            plan?.plan.scheduleMode === 'arrange'
                ? (
                      await this.plansDomain.getSchedule(userId, weekStart)
                  ).days.find(({ day }) => day.date === next.date)?.owners
                : undefined;
        // Free time can come before the first session.
        const block = focus.find(({ name }) => owners?.has(name)) ?? focus[0];
        if (!block) {
            return null;
        }
        const areaId = owners?.get(block.name)?.areaId ?? null;

        return {
            block: block.name,
            startMinute: block.startMinute,
            areaId,
            task: areaId ? this.tasksUtil.nextTask(areaId, openTasks) : null,
        };
    }

    /** FR-02: what the day's close shows, with the close itself when the day is already closed. */
    async preview(userId: string, date: string): Promise<IClosesPreview> {
        const { day, next, now } = await this.window(userId, date);
        const [{ settings }, sessions, openTasks, records, close] =
            await Promise.all([
                this.usersDomain.getOneById(userId),
                this.sessionsDomain.getList(userId, date, date),
                this.tasksDomain.getList(userId, { open: true }),
                this.habitsDomain.getRecords(userId),
                this.closesRepository.findOneByDate(userId, date),
            ]);
        const calendar = calendarOf(settings);
        const habits = this.habitsDomain
            .listAt(records, {
                day,
                // After midnight the closed day is over.
                minute:
                    localDate(now, day.timezone) === date
                        ? localMinute(now, day.timezone)
                        : DayMinutes,
                calendar,
            })
            // Not begun that day.
            .filter(({ status }) => status !== 'tomorrow');

        return {
            day,
            sessions,
            sessionCount: sessions.length,
            minutes: sessions.reduce(
                (sum, session) => sum + session.minutes,
                0,
            ),
            habits,
            unfinishedTasks: openTasks.filter(task =>
                sessions.some(session => session.taskId === task.id),
            ),
            tomorrow: await this.tomorrow(userId, next, calendar, openTasks),
            streak: this.closesUtil.longestStreak(habits),
            close,
        };
    }

    /** FR-03, TR-05: one close per day, locked at the next day's Isha. */
    async create(
        userId: string,
        { date, note, mode }: ClosesCreateRequestDto,
    ): Promise<ICloses> {
        const { next } = await this.window(userId, date);
        const close = await this.closesRepository.create(userId, {
            localDate: date,
            mode,
            note: note || null,
            locksAt: next.times.instants.isha,
        });
        if (!close) {
            throw new ClosesAlreadyClosedException();
        }

        return close;
    }

    /** FR-04: undoes the close before it locks; the day can then be closed again. */
    async undo(userId: string, id: string): Promise<void> {
        const close = await this.closesRepository.findOneById(userId, id);
        if (!close) {
            throw new ClosesNotFoundException();
        }
        const now = this.clockService.now();
        if (now >= close.locksAt) {
            throw new ClosesLockedException();
        }
        await this.closesRepository.undo(userId, id, now);
    }

    /** The note of each closed day from `from` to `to` (insights). */
    async getNotes(
        userId: string,
        from: string,
        to: string,
    ): Promise<Pick<ICloses, 'localDate' | 'note'>[]> {
        return this.closesRepository.findNotes(userId, from, to);
    }

    /** Starting fresh: all of the user's daily closes; their share images go with them. */
    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.closesRepository.deleteAll(userId, tx);
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.closesRepository.findAllForExport(userId);
    }
}
