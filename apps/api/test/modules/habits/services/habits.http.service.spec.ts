import type { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { HabitsHttpService } from '@modules/habits/services/habits.http.service';
import { HabitsUtil } from '@modules/habits/utils/habits.util';

describe('HabitsHttpService', () => {
    const habitsDomain = { getList: vi.fn(), check: vi.fn() };
    const service = new HabitsHttpService(
        habitsDomain as unknown as HabitsDomain,
        new HabitsUtil(),
    );
    const habit = {
        id: 'h1',
        name: 'Quran',
        swatch: 'teal',
        block: 'before_asr',
        minutes: 60,
        position: 0,
        window: {
            block: 'before_asr',
            startMinute: 870,
            endMinute: 930,
            moved: false,
        },
        status: 'late',
        streak: {
            current: 1,
            best: 1,
            restDayUsedThisWeek: false,
            consistency: 1,
        },
        week: [],
        slipping: false,
    };
    const dto = {
        id: 'h1',
        name: 'Quran',
        swatch: 'teal',
        block: 'before_asr',
        minutes: 60,
        position: 0,
        window: {
            block: 'before_asr',
            start: '14:30',
            end: '15:30',
            moved: false,
        },
        status: 'late',
        streak: {
            current: 1,
            best: 1,
            restDayUsedThisWeek: false,
            consistency: 1,
        },
        week: [],
        slipping: false,
    };

    it('maps the domain list to response DTOs', async () => {
        habitsDomain.getList.mockResolvedValue([habit]);

        expect(await service.getList('u1')).toEqual({ data: [dto] });
    });

    it('maps the checked habit to its DTO', async () => {
        habitsDomain.check.mockResolvedValue(habit);

        expect(await service.check('u1', 'h1')).toEqual({ data: dto });
    });
});
