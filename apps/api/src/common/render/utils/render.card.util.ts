import {
    RenderColors,
    RenderCopy,
    RenderSizes,
    RenderSwatches,
} from '@common/render/constants/render.constant';
import type { IRenderCard } from '@common/render/interfaces/render.interface';

/** The element tree satori reads (React's shape, without React). */
export interface IRenderNode {
    type: string;
    props: Record<string, unknown> & {
        children?: (IRenderNode | string)[] | IRenderNode | string;
    };
}

const SkyWidth = 1200;
const SkyHeight = 580;
const MoonPath = 'M-7 -26 A27 27 0 1 0 26 7 A21 21 0 0 1 -7 -26 Z';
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

/**
 * The day as a sky: the arc runs right to left from Fajr to Isha (further when a session starts before or ends after them),
 * each session in its area's colour, a point per prayer, the moon where the day ends. The web preview draws the same one
 * (`features/close/lib/sky.ts`).
 */
export function skySvg(
    sessions: IRenderCard['sessions'],
    prayers: IRenderCard['prayers'],
    width: number,
): string {
    const from = Math.min(
        ...prayers,
        ...sessions.map(({ startMinute }) => startMinute),
    );
    const to = Math.max(
        ...prayers,
        ...sessions.map(({ startMinute, minutes }) => startMinute + minutes),
    );
    // The ends stay a little above the horizon.
    const at = (minute: number): number =>
        0.05 + (0.9 * (minute - from)) / (to - from);
    const point = (t: number): string =>
        `${(600 + 480 * Math.cos(Math.PI * t)).toFixed(1)} ${(540 - 470 * Math.sin(Math.PI * t)).toFixed(1)}`;
    const arc = (a: number, b: number): string =>
        `M${point(a)} A480 470 0 0 0 ${point(b)}`;
    const work = sessions
        .map(
            ({ startMinute, minutes, swatch }) =>
                `<path d="${arc(at(startMinute), at(startMinute + minutes))}" stroke="${RenderSwatches[swatch]}" stroke-width="28" stroke-linecap="round"/>`,
        )
        .join('');
    const points = prayers
        .map(
            minute =>
                `<circle transform="translate(${point(at(minute))})" r="8" fill="${RenderColors.paper}"/>`,
        )
        .join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${(width * SkyHeight) / SkyWidth}" viewBox="0 0 ${SkyWidth} ${SkyHeight}"><g fill="none"><path d="${arc(0, 1)}" stroke="${RenderColors.line}" stroke-width="4"/>${work}</g>${points}<g transform="translate(${point(0.95)})"><circle r="34" fill="${RenderColors.ink}"/><path d="${MoonPath}" fill="${RenderColors.paper}"/></g></svg>`;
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
                    color: RenderColors.paper,
                    // "12 يوم" reads right to left; a bare number or "86%" stays left to right.
                    direction: ArabicText.test(value) ? 'rtl' : 'ltr',
                },
            },
            value,
        ),
        h('div', { style: { fontSize: 32, color: RenderColors.mute } }, label),
    );
}

/** FR-01: the day card (`mark` is the brand mark's SVG): the night sky of the day, right to left. */
export function cardTree(card: IRenderCard, mark: string): IRenderNode {
    const { width, height } = RenderSizes[card.format];
    const sky = width - 2 * Padding;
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
                backgroundColor: RenderColors.ink,
                color: RenderColors.paper,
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
                    width: sky,
                    height: (sky * SkyHeight) / SkyWidth,
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                },
            },
            h('img', {
                src: svgUri(skySvg(card.sessions, card.prayers, sky)),
                width: sky,
                height: (sky * SkyHeight) / SkyWidth,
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
