import {
    RenderColors,
    RenderCopy,
    RenderSizes,
} from '@common/render/constants/render.constant';
import type { IRenderCard } from '@common/render/interfaces/render.interface';

/** The element tree satori reads (React's shape, without React). */
export interface IRenderNode {
    type: string;
    props: Record<string, unknown> & {
        children?: (IRenderNode | string)[] | IRenderNode | string;
    };
}

const DayMinutes = 1440;
const Padding = 96;
const ArabicText = /[\u0600-\u06FF]/;

function h(
    type: string,
    props: Record<string, unknown>,
    ...children: (IRenderNode | string | null)[]
): IRenderNode {
    const kept = children.filter(
        (child): child is IRenderNode | string => child !== null,
    );

    return { type, props: { ...props, children: kept } };
}

const svgUri = (svg: string): string =>
    `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** The prayer-clock ring of the day: 24 h around, midnight at the top, each session a lapis arc, each prayer an ink tick. */
export function ringSvg(
    sessions: IRenderCard['sessions'],
    prayers: IRenderCard['prayers'],
    size: number,
): string {
    const stroke = size * 0.07;
    const radius = (size - stroke) / 2;
    const centre = size / 2;
    const point = (minute: number, at = radius): string => {
        const angle = (minute / DayMinutes) * 2 * Math.PI - Math.PI / 2;

        return `${centre + at * Math.cos(angle)},${centre + at * Math.sin(angle)}`;
    };
    const ticks = prayers
        .map(
            minute =>
                `<path d="M${point(minute, radius - stroke / 2)} L${point(minute, radius + stroke / 2)}" stroke="${RenderColors.ink}" stroke-width="${stroke / 6}"/>`,
        )
        .join('');
    const arcs = sessions
        .map(({ startMinute, minutes }) => {
            // A whole-day arc would start and end on one point and draw nothing.
            const end = Math.min(
                startMinute + minutes,
                startMinute + DayMinutes - 1,
            );
            const large = end - startMinute > DayMinutes / 2 ? 1 : 0;

            return `<path d="M${point(startMinute)} A${radius} ${radius} 0 ${large} 1 ${point(end)}" fill="none" stroke="${RenderColors.lapis}" stroke-width="${stroke}"/>`;
        })
        .join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${centre}" cy="${centre}" r="${radius}" fill="none" stroke="${RenderColors.line}" stroke-width="${stroke}"/>${arcs}${ticks}</svg>`;
}

/** `h:mm`. */
export function hours(minutes: number): string {
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** The date in Arabic with Latin digits, for example "السبت 19 ديسمبر 2026". */
export function arabicDate(date: string): string {
    return new Intl.DateTimeFormat('ar-u-nu-latn', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${date}T00:00:00Z`));
}

function stat(value: string, label: string): IRenderNode {
    return h(
        'div',
        {
            style: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
            },
        },
        h(
            'div',
            {
                style: {
                    fontFamily: 'Geist Mono',
                    fontSize: 64,
                    color: RenderColors.ink,
                    // "12 يوم" reads right to left; a bare number or "86%" stays left to right.
                    direction: ArabicText.test(value) ? 'rtl' : 'ltr',
                },
            },
            value,
        ),
        h('div', { style: { fontSize: 32, color: RenderColors.mute } }, label),
    );
}

/** FR-01: the day card (`mark` is the brand mark's SVG) in the light theme, right to left. */
export function cardTree(card: IRenderCard, mark: string): IRenderNode {
    const { width, height } = RenderSizes[card.format];
    const ring = card.format === 'story' ? 760 : 600;
    const { streak } = card;

    return h(
        'div',
        {
            style: {
                // Satori sizes the content box: the padding comes on top.
                width: width - 2 * Padding,
                height: height - 2 * Padding,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: Padding,
                backgroundColor: RenderColors.paper,
                color: RenderColors.ink,
                fontFamily: 'Alexandria',
            },
        },
        h(
            'div',
            {
                style: {
                    display: 'flex',
                    width: '100%',
                    flexDirection: 'row-reverse',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                },
            },
            h('img', { src: svgUri(mark), width: 120, height: 120 }),
            h(
                'div',
                { style: { fontSize: 40, color: RenderColors.mute } },
                arabicDate(card.date),
            ),
        ),
        h(
            'div',
            {
                style: {
                    display: 'flex',
                    position: 'relative',
                    width: ring,
                    height: ring,
                    alignItems: 'center',
                    justifyContent: 'center',
                },
            },
            h('img', {
                src: svgUri(ringSvg(card.sessions, card.prayers, ring)),
                width: ring,
                height: ring,
                style: { position: 'absolute', top: 0, left: 0 },
            }),
            h(
                'div',
                {
                    style: {
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 12,
                    },
                },
                h(
                    'div',
                    { style: { fontFamily: 'Geist Mono', fontSize: 132 } },
                    hours(card.minutes),
                ),
                h(
                    'div',
                    { style: { fontSize: 40, color: RenderColors.mute } },
                    RenderCopy.focusHours,
                ),
            ),
        ),
        h(
            'div',
            {
                style: {
                    display: 'flex',
                    width: '100%',
                    flexDirection: 'row-reverse',
                    justifyContent: 'space-around',
                },
            },
            stat(String(card.sessionCount), RenderCopy.sessions),
            streak
                ? stat(
                      `${streak.days} ${RenderCopy.days}`,
                      `${RenderCopy.streak} · ${streak.habitName}`,
                  )
                : null,
            streak
                ? stat(
                      `${Math.round(streak.consistency * 100)}%`,
                      RenderCopy.consistency,
                  )
                : null,
        ),
        card.note
            ? h(
                  'div',
                  {
                      style: {
                          direction: 'rtl',
                          display: 'flex',
                          fontSize: 44,
                          fontWeight: 700,
                          textAlign: 'center',
                          lineHeight: 1.5,
                      },
                  },
                  card.note,
              )
            : null,
    );
}
