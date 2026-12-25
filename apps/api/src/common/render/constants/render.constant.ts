import type { ShareFormat, Swatch } from '@tis3a/contracts';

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
 * The dark theme of the brand kit: the card is the night sky the day closes on, whatever the app's theme.
 * @public
 */
export const RenderColors = {
    ink: '#0E0E10',
    paper: '#F3F1EC',
    mute: '#8C8B90',
    line: '#2A2A2F',
} as const;

/**
 * The area colours on ink (the dark `--swatch-*` tokens of the web app).
 * @public
 */
export const RenderSwatches: Readonly<Record<Swatch, string>> = {
    violet: '#B48BD8',
    slate: '#8FA5BA',
    ochre: '#E0A03A',
    rose: '#E08AA3',
    forest: '#6FB382',
    teal: '#5CBAC2',
    brick: '#E0866A',
    khaki: '#B8B062',
};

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
