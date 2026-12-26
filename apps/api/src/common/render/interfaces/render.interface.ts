import type { Prayer, ShareFormat } from '@tis3a/contracts';

/** What the card of a day or a week shows: only how much the user focused, never what on. */
export interface IRenderCard {
    format: ShareFormat;
    /** `YYYY-MM-DD`: the day, or the first one of the week. */
    date: string;
    /** The last day of the week; `null` on the card of a day. */
    weekEnd: string | null;
    minutes: number;
    /** The prayer after which the user focused most: it sets the light of the room. */
    prayer: Prayer;
    /** Where the reader finds tis3a, for example `tis3a.app`. */
    address: string;
}

/** The brand mark's SVG for a light and for a dark ground. */
export interface IRenderMarks {
    ink: string;
    paper: string;
}

/** The colours of the room at one time of the day; `sun` is the moon at night. */
export interface IRenderLight {
    wall: string;
    sky: string;
    farHill: string;
    nearHill: string;
    tree: string;
    sun: { color: string; x: number; y: number };
    curtain: string;
    deskTop: string;
    deskFront: string;
}
