/**
 * Time and date contents of the apps: formats of the texts and the drawn kinds (calendar sheet, month, week bar, binary
 * clock, bar of the seconds). Pure functions, shared by the adapter and the app editor.
 */
import type { DrawCommand } from 'awtrix-ng-api';
import type { Align, Box } from './model';
import { fontMetrics } from './fonts';
import { glyphRows } from './glyphs';

export type ClockSource = 'time' | 'date' | 'weekday';
/** Drawn by the adapter instead of a text */
export type ClockKind = 'binary' | 'seconds' | 'sheet' | 'month' | 'week';

/** Drawn kinds of each source */
export const CLOCK_KINDS: Readonly<Record<ClockSource, readonly ClockKind[]>> = {
    time: ['seconds', 'binary'],
    date: ['sheet', 'month'],
    weekday: ['week'],
};

/** Settings of a time or date (missing = default, which depends on the language of the system) */
export interface ClockOptions {
    /** time: with seconds */
    seconds?: boolean;
    /** time: seconds like the other digits, or small at their bottom or top (without a colon) */
    secondsSize?: 'same' | 'bottom' | 'top';
    hour12?: boolean;
    /** time: AM / PM after the time (hour12 only) */
    ampm?: boolean;
    /** time: hour with two digits (default true) */
    leadingZero?: boolean;
    /** time: the colons blink every second */
    blink?: boolean;
    /** time: blinking colons fade in and out (devices without region layouts: they blink) */
    fade?: boolean;
    dateOrder?: 'dmy' | 'mdy' | 'ymd';
    dateSeparator?: 'dot' | 'slash' | 'dash';
    dateYear?: 'none' | 'two' | 'four';
    monthNames?: boolean;
    /** date: short weekday before the date */
    withWeekday?: boolean;
    /** weekday: short name */
    shortName?: boolean;
    weekStart?: 'monday' | 'sunday';
    /** calendar sheet: text at the top */
    sheetHead?: 'month' | 'weekday';
    /** further colors, see CLOCK_COLORS */
    color2?: string;
    color3?: string;
}

/**
 * Default colors [color, color2, color3]:
 * - seconds: bar, track
 * - binary: hours, minutes, seconds
 * - sheet: head, day, paper
 * - month: days, weekends, today
 * - week: today, other days, weekends
 */
export const CLOCK_COLORS: Readonly<Record<ClockKind, readonly string[]>> = {
    seconds: ['#4DA6FF', '#202830'],
    binary: ['#FF5030', '#45D483', '#4DA6FF'],
    sheet: ['#FF0000', '#000000', '#FFFFFF'],
    month: ['#8090A0', '#FF5030', '#FFFFFF'],
    week: ['#FFFFFF', '#404850', '#704038'],
};

const COLOR = /^#[0-9A-Fa-f]{6}$/;
const SEPARATORS = { dot: '.', slash: '/', dash: '-' } as const;
const two = (n: number): string => String(n).padStart(2, '0');

/**
 * Checks the settings of a time or date, unknown values are dropped
 *
 * @param raw - content from the configuration
 */
export function normalizeClockOptions(raw: Record<string, unknown>): ClockOptions {
    const result: Record<string, unknown> = {};
    for (const key of ['seconds', 'hour12', 'ampm', 'blink', 'fade', 'monthNames', 'withWeekday', 'shortName']) {
        if (raw[key] === true) {
            result[key] = true;
        }
    }
    if (!result.blink) {
        delete result.fade;
    }
    if (raw.leadingZero === false) {
        result.leadingZero = false;
    }
    const allowed: Record<string, readonly string[]> = {
        secondsSize: ['same', 'bottom', 'top'],
        dateOrder: ['dmy', 'mdy', 'ymd'],
        dateSeparator: ['dot', 'slash', 'dash'],
        dateYear: ['none', 'two', 'four'],
        weekStart: ['monday', 'sunday'],
        sheetHead: ['month', 'weekday'],
    };
    for (const [key, values] of Object.entries(allowed)) {
        if (values.includes(raw[key] as string)) {
            result[key] = raw[key];
        }
    }
    for (const key of ['color2', 'color3']) {
        if (typeof raw[key] === 'string' && COLOR.test(raw[key])) {
            result[key] = raw[key].toUpperCase();
        }
    }
    return result;
}

function shortName(now: Date, lang: string, options: Intl.DateTimeFormatOptions): string {
    return now.toLocaleDateString(lang || 'en', options).replace(/\.$/, '');
}

/** Part of a time with its color (undefined: color of the content, null: not drawn) */
export interface TextPart {
    text: string;
    color?: string | null;
    /** in the font "small", at the bottom or top of the other parts */
    small?: 'bottom' | 'top';
    /** fades in and out, drawn on its own */
    pulse?: boolean;
}

/**
 * Parts of the time: numbers, colons and seconds can have their own colors, blinking colons are left out every other
 * second (their place stays free)
 *
 * @param now - time to show
 * @param options - settings
 * @param smallSeconds - the seconds are drawn small, see secondsSize
 */
export function timeParts(now: Date, options: ClockOptions = {}, smallSeconds = false): TextPart[] {
    const hour = options.hour12 ? now.getHours() % 12 || 12 : now.getHours();
    const colon: TextPart =
        options.blink && options.fade
            ? { text: ':', color: options.color2, pulse: true }
            : { text: ':', color: options.blink && now.getSeconds() % 2 ? null : options.color2 };
    const parts: TextPart[] = [
        { text: options.leadingZero === false ? String(hour) : two(hour) },
        colon,
        { text: two(now.getMinutes()) },
    ];
    if (options.seconds) {
        const seconds: TextPart = { text: two(now.getSeconds()), color: options.color3 };
        if (smallSeconds) {
            parts.push({ ...seconds, small: options.secondsSize === 'top' ? 'top' : 'bottom' });
        } else {
            parts.push(colon, seconds);
        }
    }
    if (options.hour12 && options.ampm) {
        parts.push({ text: now.getHours() < 12 ? ' AM' : ' PM' });
    }
    return parts;
}

function dateText(now: Date, lang: string, options: ClockOptions): string {
    const order = options.dateOrder ?? (lang === 'en' ? 'mdy' : 'dmy');
    const separator = SEPARATORS[options.dateSeparator ?? (lang === 'en' ? 'slash' : 'dot')];
    const yearMode = options.dateYear ?? 'none';
    const year =
        yearMode === 'none' ? '' : yearMode === 'two' ? two(now.getFullYear() % 100) : String(now.getFullYear());
    const day = two(now.getDate());

    let text: string;
    if (options.monthNames) {
        const month = shortName(now, lang, { month: 'short' });
        // "25. Dez" is a number with a dot in these languages only
        const dayText = `${now.getDate()}${order === 'dmy' && ['de', 'pl'].includes(lang) ? '.' : ''}`;
        const parts = { dmy: [dayText, month, year], mdy: [month, dayText, year], ymd: [year, month, dayText] }[order];
        text = parts.filter(Boolean).join(' ');
    } else {
        const month = two(now.getMonth() + 1);
        const parts = { dmy: [day, month, year], mdy: [month, day, year], ymd: [year, month, day] }[order];
        text = parts.filter(Boolean).join(separator);
        if (!year && separator === '.' && order === 'dmy') {
            text += '.';
        }
    }
    return options.withWeekday ? `${shortName(now, lang, { weekday: 'short' })} ${text}` : text;
}

/**
 * Text of the clock sources
 *
 * @param source - time, date or weekday
 * @param now - date to show
 * @param lang - language of the system
 * @param options - format
 */
export function clockText(source: ClockSource, now: Date, lang: string, options: ClockOptions = {}): string {
    if (source === 'time') {
        return timeParts(now, options)
            .map(part => part.text)
            .join('');
    }
    if (source === 'date') {
        return dateText(now, lang, options);
    }
    return options.shortName
        ? shortName(now, lang, { weekday: 'short' })
        : now.toLocaleDateString(lang || 'en', { weekday: 'long' });
}

/** Advance of a character with enlarged pixels (tight: one pixel between the characters instead of two) */
function advance(char: string, font: string, scale: number, tight: boolean): number {
    const metrics = fontMetrics(font);
    return (metrics.widths[char] ?? metrics.defaultWidth) * scale - (tight ? 1 : 0);
}

/**
 * Width of a drawn text without the space after its last character
 *
 * @param text - text
 * @param font - font
 * @param scale - size of a pixel
 * @param tight - one pixel between the characters
 */
export function drawnWidth(text: string, font = 'small', scale = 1, tight = false): number {
    const sum = [...text].reduce((width, char) => width + advance(char, font, scale, tight), 0);
    return Math.max(sum - (tight ? 1 : scale), 0);
}

/** Font of a part */
interface PartStyle {
    font: string;
    scale: number;
    tight: boolean;
}

function styleOf(part: TextPart, main: PartStyle): PartStyle {
    return part.small ? { font: 'small', scale: 1, tight: false } : main;
}

/**
 * Width of drawn parts without the space after the last character
 *
 * @param parts - parts of the text
 * @param main - font of all parts which are not small
 */
export function partsWidth(parts: readonly TextPart[], main: PartStyle): number {
    let x = 0;
    let end = 0;
    for (const part of parts) {
        const { font, scale, tight } = styleOf(part, main);
        for (const char of part.text) {
            end = x + advance(char, font, scale, false) - scale;
            x += advance(char, font, scale, tight);
        }
    }
    return Math.max(end, 0);
}

/**
 * All characters of a text can be drawn
 *
 * @param text - text
 * @param font - font
 */
export function canDraw(text: string, font: string): boolean {
    return [...text].every(char => char === ' ' || !!glyphRows(font, char));
}

/** Cuts a filled rectangle to the area, undefined if nothing is left */
function rect(x: number, y: number, w: number, h: number, color: string, area: Box): DrawCommand | undefined {
    const left = Math.max(x, 0);
    const top = Math.max(y, 0);
    const right = Math.min(x + w, area[2]);
    const bottom = Math.min(y + h, area[3]);
    return right > left && bottom > top ? ['rectFill', left, top, right - left, bottom - top, color] : undefined;
}

/**
 * Draw commands of a text, relative to its box and cut to it
 *
 * @param box - box of the text
 * @param parts - parts of the text with their colors
 * @param options - position and font
 * @param options.x - left edge
 * @param options.top - row of the top of the capital letters
 * @param options.color - color of parts without an own one
 * @param options.font - font
 * @param options.scale - size of a pixel
 * @param options.tight - one pixel between the characters
 */
export function partCommands(
    box: Box,
    parts: readonly TextPart[],
    options: { x: number; top: number; color: string; font?: string; scale?: number; tight?: boolean },
): DrawCommand[] {
    const main = { font: options.font ?? 'small', scale: options.scale ?? 1, tight: !!options.tight };
    const height = fontMetrics(main.font).capHeight * main.scale;
    const commands: DrawCommand[] = [];
    let { x } = options;
    for (const part of parts) {
        const { font, scale, tight } = styleOf(part, main);
        const { above, capHeight } = fontMetrics(font);
        const top = options.top + (part.small === 'bottom' ? height - capHeight : 0);
        for (const char of part.text) {
            const rows = part.color === null ? [] : (glyphRows(font, char) ?? []);
            rows.forEach((bits, row) => {
                for (let column = 0; bits >> column; column++) {
                    let length = 0;
                    while ((bits >> (column + length)) & 1) {
                        length++;
                    }
                    if (length) {
                        // row 0 of a glyph is the row above the y of the text
                        const command = rect(
                            x + column * scale,
                            top + (row + above - 1) * scale,
                            length * scale,
                            scale,
                            part.color ?? options.color,
                            box,
                        );
                        if (command) {
                            commands.push(command);
                        }
                        column += length;
                    }
                }
            });
            x += advance(char, font, scale, tight);
        }
    }
    return commands;
}

function start(align: Align, width: number, used: number): number {
    return align === 'start' ? 0 : align === 'end' ? width - used : Math.floor((width - used) / 2);
}

/** Day of the week counted from the start of the week (0..6) */
function weekColumn(day: number, monday: boolean): number {
    return monday ? (day + 6) % 7 : day;
}

function sheet(box: Box, align: Align, now: Date, lang: string, o: ClockOptions, colors: string[]): DrawCommand[] {
    const [, , w, h] = box;
    const large = h >= 16 && w >= 17;
    const withText = h >= 11 && w >= 13;
    const width = large ? 17 : withText ? 13 : 9;
    const head = withText ? 6 : h >= 8 ? 2 : 0;
    const x = start(align, w, width);
    const commands: DrawCommand[] = [['rectFill', x, 0, width, h, colors[2]]];
    if (head) {
        commands.push(['rectFill', x, 0, width, head, colors[0]]);
    }
    if (withText) {
        const name = shortName(now, lang, o.sheetHead === 'weekday' ? { weekday: 'short' } : { month: 'short' });
        let text = name.toLocaleUpperCase(lang || 'en');
        while (text && drawnWidth(text) > width - 2) {
            text = text.slice(0, -1);
        }
        commands.push(
            ...partCommands(box, [{ text }], {
                x: x + Math.floor((width - drawnWidth(text)) / 2),
                top: 0,
                color: colors[2],
            }),
        );
    }
    const day = String(now.getDate());
    const scale = large ? 2 : 1;
    commands.push(
        ...partCommands(box, [{ text: day }], {
            x: x + Math.floor((width - drawnWidth(day, 'small', scale)) / 2),
            top: head + Math.floor((h - head - 5 * scale) / 2),
            color: colors[1],
            scale,
        }),
    );
    return commands;
}

function month(box: Box, align: Align, now: Date, monday: boolean, colors: string[]): DrawCommand[] {
    const [, , w, h] = box;
    const gap = w >= 13 ? 1 : 0;
    const cell = Math.min(Math.floor((w - 6 * gap) / 7), 3);
    const first = weekColumn(new Date(now.getFullYear(), now.getMonth(), 1).getDay(), monday);
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const rows = Math.ceil((first + days) / 7);
    const rowGap = h >= rows * 2 - 1 ? 1 : 0;
    const rowHeight = Math.min(Math.max(Math.floor((h - (rows - 1) * rowGap) / rows), 1), 2);
    const x = start(align, w, 7 * cell + 6 * gap);
    const y = Math.floor((h - rows * rowHeight - (rows - 1) * rowGap) / 2);
    const commands: DrawCommand[] = [];
    for (let day = 1; day <= days; day++) {
        const index = first + day - 1;
        const column = index % 7;
        const weekend = monday ? column >= 5 : column === 0 || column === 6;
        commands.push([
            'rectFill',
            x + column * (cell + gap),
            y + Math.floor(index / 7) * (rowHeight + rowGap),
            cell,
            rowHeight,
            day === now.getDate() ? colors[2] : weekend ? colors[1] : colors[0],
        ]);
    }
    return commands;
}

function week(box: Box, align: Align, now: Date, monday: boolean, colors: string[]): DrawCommand[] {
    const [, , w, h] = box;
    const gap = w >= 13 ? 1 : 0;
    const cell = Math.floor((w - 6 * gap) / 7);
    const x = start(align, w, 7 * cell + 6 * gap);
    const today = weekColumn(now.getDay(), monday);
    return Array.from({ length: 7 }, (_, column): DrawCommand => {
        const weekend = monday ? column >= 5 : column === 0 || column === 6;
        const color = column === today ? colors[0] : weekend ? colors[2] : colors[1];
        return ['rectFill', x + column * (cell + gap), 0, cell, h, color];
    });
}

function binary(box: Box, align: Align, now: Date, withSeconds: boolean, colors: string[]): DrawCommand[] {
    const [, , w, h] = box;
    const values = [now.getHours(), now.getMinutes(), ...(withSeconds ? [now.getSeconds()] : [])];
    const gap = w >= 11 ? 1 : 0;
    const rowGap = h >= values.length * 2 - 1 ? 1 : 0;
    const height = Math.floor((h - (values.length - 1) * rowGap) / values.length);
    const cell = Math.min(Math.floor((w - 5 * gap) / 6), height * 2);
    const x = start(align, w, 6 * cell + 5 * gap);
    const y = Math.floor((h - values.length * height - (values.length - 1) * rowGap) / 2);
    return values.flatMap((value, row) =>
        Array.from(
            { length: 6 },
            (_, bit): DrawCommand => [
                'rectFill',
                x + bit * (cell + gap),
                y + row * (height + rowGap),
                cell,
                height,
                (value >> (5 - bit)) & 1 ? colors[row] : '#202020',
            ],
        ),
    );
}

/** Smallest size [width, height] of the drawn kinds */
function minimum(kind: ClockKind, withSeconds: boolean): [number, number] {
    switch (kind) {
        case 'sheet':
            return [9, 5];
        case 'month':
            return [7, 6];
        case 'week':
            return [7, 1];
        case 'binary':
            return [6, withSeconds ? 3 : 2];
        default:
            return [2, 1];
    }
}

/**
 * Draw commands of a drawn kind, relative to its box - undefined if the box is too small
 *
 * @param kind - what to draw
 * @param box - box of the area
 * @param align - horizontal alignment
 * @param clock - time and language
 * @param clock.now - time to show
 * @param clock.lang - language of the system
 * @param options - settings and colors
 */
export function clockCommands(
    kind: ClockKind,
    box: Box,
    align: Align,
    clock: { now: Date; lang: string },
    options: ClockOptions & { color?: string },
): DrawCommand[] | undefined {
    const [, , w, h] = box;
    const [minWidth, minHeight] = minimum(kind, !!options.seconds);
    if (w < minWidth || h < minHeight) {
        return undefined;
    }
    const defaults = CLOCK_COLORS[kind];
    const colors = [options.color, options.color2, options.color3].map((color, i) => color ?? defaults[i] ?? '#FFFFFF');
    const monday = (options.weekStart ?? (clock.lang === 'en' ? 'sunday' : 'monday')) === 'monday';
    switch (kind) {
        case 'sheet':
            return sheet(box, align, clock.now, clock.lang, options, colors);
        case 'month':
            return month(box, align, clock.now, monday, colors);
        case 'week':
            return week(box, align, clock.now, monday, colors);
        case 'binary':
            return binary(box, align, clock.now, !!options.seconds, colors);
        default: {
            const filled = Math.round((w * clock.now.getSeconds()) / 59);
            const commands: DrawCommand[] = [['rectFill', 0, 0, w, h, colors[1]]];
            if (filled) {
                commands.push(['rectFill', 0, 0, filled, h, colors[0]]);
            }
            return commands;
        }
    }
}
