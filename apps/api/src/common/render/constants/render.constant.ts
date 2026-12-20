import type { ShareFormat } from '@tis3a/contracts';

/**
 * Pixel size of each share format: Story 9:16, Post 3:4.
 * @public
 */
export const RenderSizes: Readonly<
    Record<ShareFormat, { width: number; height: number }>
> = {
    story: { width: 1080, height: 1920 },
    post: { width: 1080, height: 1440 },
};

/**
 * The light theme of the brand kit: the card is never dark.
 * @public
 */
export const RenderColors = {
    paper: '#F3F1EC',
    ink: '#0E0E10',
    mute: '#6B6A66',
    line: '#E3E0D8',
    lapis: '#2F45E0',
} as const;

/**
 * The card's Arabic copy.
 * @public
 */
export const RenderCopy = {
    focusHours: 'ساعات التركيز',
    sessions: 'الجلسات',
    streak: 'أطول سلسلة',
    days: 'يوم',
    consistency: 'الالتزام',
} as const;
