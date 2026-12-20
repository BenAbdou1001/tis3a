import type { InsightsDomain } from '@modules/insights/domains/insights.domain';
import { InsightsHttpService } from '@modules/insights/services/insights.http.service';
import { InsightsUtil } from '@modules/insights/utils/insights.util';

describe('InsightsHttpService', () => {
    const insightsDomain = { getInsights: vi.fn() };
    const service = new InsightsHttpService(
        insightsDomain as unknown as InsightsDomain,
        new InsightsUtil(),
    );

    it('passes the range to the domain and maps the source to the response DTO', async () => {
        insightsDomain.getInsights.mockResolvedValue({
            from: '2026-12-14',
            to: '2026-12-20',
            today: '2026-12-16',
            timezone: 'Africa/Algiers',
            weekStartDow: 0,
            sessions: [],
            previousSessions: [],
            days: [],
            planDates: [],
            plannedMinutes: [],
            habits: { habits: [], checks: [] },
            areas: [],
        });

        const { data } = await service.get('u1', {
            from: '2026-12-14',
            to: '2026-12-20',
        });

        expect(insightsDomain.getInsights).toHaveBeenCalledWith(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );
        expect(data).toMatchObject({
            from: '2026-12-14',
            to: '2026-12-20',
            focus: { minutes: 0, sessions: 0 },
            previous: { minutes: 0, sessions: 0 },
            barUnit: 'day',
            observations: [],
        });
        expect(data.periods).toHaveLength(6);
    });
});
