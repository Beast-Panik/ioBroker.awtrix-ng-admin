/**
 * Apps of the app editor: the display is split into areas, each area shows one content or several in turn (values of
 * states, own texts, time, icons, bars, charts). Shared by the adapter and the editor (no imports of Node APIs).
 *
 * An area is turned into the elements of a layout for the content it shows at the moment, so both renderers
 * (region layout and classic app) and the data sources are used unchanged.
 */
import type { Align, Box, LayoutElement, TextElement, Thresholds } from './model';
import { ELEMENT_ID_PATTERN, MAX_ELEMENTS, clampBox, normalizeElement, parseSizeKey } from './model';
import type { ResolvedElement, ValueContext } from './resolve';
import { resolveElement } from './resolve';
import { textWidth } from './fonts';
import { fitsDoubled } from './render';

export type ContentKind = 'text' | 'iconText' | 'icon' | 'progress' | 'chart';
/** state: value of a state, text: own text, time / date / weekday: clock, input: written by a script, history: chart */
export type ContentSource = 'state' | 'text' | 'time' | 'date' | 'weekday' | 'input' | 'history';
/** auto: scrolls if the text is too long, always, never */
export type ContentScroll = 'auto' | 'always' | 'never';
export type ContentSpeed = 'slow' | 'normal' | 'fast';

export interface AreaContent {
    /** unique within the app (part of the state id of the source input) */
    id: string;
    kind: ContentKind;
    source: ContentSource;
    /** source state / history */
    oid?: string;
    /** source text */
    text?: string;
    /** shown before / after the value */
    before?: string;
    after?: string;
    /** show the unit of the state (default true) */
    unit?: boolean;
    decimals?: number;
    color?: string;
    thresholds?: Thresholds;
    icon?: string;
    /** value range of bars */
    min?: number;
    max?: number;
    historyInstance?: string;
    scroll?: ContentScroll;
    speed?: ContentSpeed;
}

export interface AreaPlace {
    box: Box;
    /** the area is not shown on displays of this size */
    hidden?: boolean;
}

export interface Area {
    id: string;
    /** seconds each content is shown (scrolling texts always run through once) */
    interval: number;
    align: Align;
    contents: AreaContent[];
    /** key: "<width>x<height>" */
    places: Record<string, AreaPlace>;
}

/** Percent of the scroll speed of the device (100 = 21 pixels per second) */
export const SCROLL_SPEED: Readonly<Record<ContentSpeed, number>> = { slow: 50, normal: 100, fast: 200 };
const PIXELS_PER_SECOND = 21;
/** pause of the device before a text starts to move */
export const SCROLL_HOLD_MS = 1000;
/** pixels between two runs of a text */
export const SCROLL_GAP = 8;

/**
 * Pixels per second of a scrolling text
 *
 * @param percent - speed in percent of the default speed
 */
export function pixelsPerSecond(percent = 100): number {
    return (PIXELS_PER_SECOND * percent) / 100;
}

export const MIN_INTERVAL = 2;
export const MAX_INTERVAL = 600;
const MAX_CONTENTS = 12;
export const ICON_WIDTH = 8;
const ICON_GAP = 2;

const KINDS: readonly ContentKind[] = ['text', 'iconText', 'icon', 'progress', 'chart'];
const SOURCES: readonly ContentSource[] = ['state', 'text', 'time', 'date', 'weekday', 'input', 'history'];

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return allowed.includes(value as T) ? (value as T) : fallback;
}

function text(value: unknown, max = 400): string | undefined {
    return typeof value === 'string' && value !== '' ? value.slice(0, max) : undefined;
}

function normalizeContent(raw: unknown): AreaContent | undefined {
    if (!raw || typeof raw !== 'object') {
        return undefined;
    }
    const c = raw as Record<string, unknown>;
    const id = typeof c.id === 'string' ? c.id.trim() : '';
    if (!ELEMENT_ID_PATTERN.test(id)) {
        return undefined;
    }
    const result: AreaContent = {
        id,
        kind: oneOf(c.kind, KINDS, 'text'),
        source: oneOf(c.source, SOURCES, 'state'),
        scroll: oneOf(c.scroll, ['auto', 'always', 'never'] as const, 'auto'),
        speed: oneOf(c.speed, ['slow', 'normal', 'fast'] as const, 'normal'),
        unit: c.unit !== false,
    };
    // colors, limits, decimals and the value range are checked like those of a layout element
    const checked = normalizeElement({ ...c, id, type: 'text', box: [0, 0, 1, 1] }, 1, 1);
    const range = normalizeElement({ ...c, id, type: 'progress', box: [0, 0, 1, 1] }, 1, 1);
    if (checked?.type === 'text') {
        result.color = checked.color;
        result.decimals = checked.decimals;
        result.thresholds = checked.thresholds;
    }
    if (range?.type === 'progress') {
        result.min = range.min;
        result.max = range.max;
    }
    result.oid = text(c.oid)?.trim();
    result.text = text(c.text);
    result.before = text(c.before, 100);
    result.after = text(c.after, 100);
    result.icon = text(c.icon, 100)?.trim();
    result.historyInstance = text(c.historyInstance, 100)?.trim();
    for (const key of Object.keys(result) as Array<keyof AreaContent>) {
        if (result[key] === undefined) {
            delete result[key];
        }
    }
    return result;
}

/**
 * Checks and cleans the areas of an app: invalid areas and contents are dropped, ids are unique within the app
 *
 * @param raw - areas from the configuration
 */
export function normalizeAreas(raw: unknown): Area[] {
    const areas: Area[] = [];
    const areaIds = new Set<string>();
    const contentIds = new Set<string>();
    for (const entry of Array.isArray(raw) ? raw : []) {
        const a = (entry ?? {}) as Record<string, unknown>;
        const id = typeof a.id === 'string' ? a.id.trim() : '';
        if (!ELEMENT_ID_PATTERN.test(id) || areaIds.has(id) || areas.length >= MAX_ELEMENTS) {
            continue;
        }
        const contents: AreaContent[] = [];
        for (const rawContent of Array.isArray(a.contents) ? a.contents : []) {
            const content = normalizeContent(rawContent);
            if (content && !contentIds.has(content.id) && contents.length < MAX_CONTENTS) {
                contentIds.add(content.id);
                contents.push(content);
            }
        }
        const places: Record<string, AreaPlace> = {};
        for (const [key, value] of Object.entries((a.places ?? {}) as Record<string, AreaPlace | null>)) {
            const size = parseSizeKey(key);
            if (size && value && typeof value === 'object') {
                places[key] = {
                    box: clampBox(value.box, size.width, size.height),
                    ...(value.hidden === true ? { hidden: true } : {}),
                };
            }
        }
        const interval = Number(a.interval);
        areaIds.add(id);
        areas.push({
            id,
            interval: Number.isFinite(interval) ? Math.min(Math.max(interval, MIN_INTERVAL), MAX_INTERVAL) : 5,
            align: oneOf(a.align, ['start', 'center', 'end'] as const, 'center'),
            contents,
            places,
        });
    }
    return areas;
}

/** Areas shown on a display of this size (without empty and hidden ones) */
export function visibleAreas(areas: readonly Area[], size: string): Area[] {
    return areas.filter(a => a.contents.length > 0 && a.places[size] && !a.places[size].hidden);
}

/** The app shows the time or date and has to be transferred every minute */
export function usesClock(areas: readonly Area[]): boolean {
    return areas.some(a => a.contents.some(c => c.source === 'time' || c.source === 'date' || c.source === 'weekday'));
}

/**
 * Text of the clock sources
 *
 * @param source - time, date or weekday
 * @param now - date to show
 * @param lang - language of the system
 */
export function clockText(source: 'time' | 'date' | 'weekday', now: Date, lang: string): string {
    const two = (n: number): string => String(n).padStart(2, '0');
    if (source === 'time') {
        return `${two(now.getHours())}:${two(now.getMinutes())}`;
    }
    if (source === 'date') {
        return lang === 'en'
            ? `${two(now.getMonth() + 1)}/${two(now.getDate())}`
            : `${two(now.getDate())}.${two(now.getMonth() + 1)}.`;
    }
    return now.toLocaleDateString(lang || 'en', { weekday: 'long' });
}

/** Element of the layout that reads the value of a content (also used to subscribe the states) */
export function contentElement(content: AreaContent, box: Box = [0, 0, 1, 1]): LayoutElement {
    const base = { id: content.id, box, ...(content.color ? { color: content.color } : {}) };
    if (content.kind === 'icon') {
        return {
            ...base,
            type: 'icon',
            source: 'static',
            icon: content.icon ?? '',
            ...(content.source === 'state' && content.oid ? { oid: content.oid } : {}),
            thresholds: content.thresholds,
        };
    }
    if (content.kind === 'progress') {
        return {
            ...base,
            type: 'progress',
            source: content.source === 'input' ? 'input' : 'state',
            oid: content.oid,
            min: content.min,
            max: content.max,
            thresholds: content.thresholds,
        };
    }
    if (content.kind === 'chart') {
        return {
            ...base,
            type: 'chart',
            source: content.source === 'history' ? 'history' : content.source === 'input' ? 'input' : 'state',
            chartType: 'bar',
            historyInstance: content.historyInstance,
            oid: content.oid,
            mode: 'last',
        };
    }
    return {
        ...base,
        type: 'text',
        source: content.source === 'state' || content.source === 'input' ? content.source : 'static',
        text: content.source === 'state' && content.unit !== false ? '%s %u' : '%s',
        oids: content.source === 'state' && content.oid ? [content.oid] : undefined,
        decimals: content.decimals,
        valign: 'center',
        textCase: 'asTyped',
        thresholds: content.thresholds,
    };
}

/** What an area shows at the moment */
export interface ResolvedArea {
    elements: ResolvedElement[];
    /** time one run of the scrolling text takes (0: the text stands still) */
    scrollMs: number;
    /** shown text */
    text?: string;
}

/**
 * Elements of an area for one of its contents with the current values
 *
 * @param area - the area
 * @param content - content to show
 * @param size - size of the display, e.g. 52x16
 * @param ctx - values of the states
 * @param clock - current time and language
 * @param clock.now - current time
 * @param clock.lang - language of the system
 */
export function resolveArea(
    area: Area,
    content: AreaContent,
    size: string,
    ctx: ValueContext,
    clock: { now: Date; lang: string },
): ResolvedArea {
    const box = area.places[size].box;
    if (content.kind !== 'text' && content.kind !== 'iconText') {
        return { elements: [resolveElement(contentElement(content, box), ctx)], scrollMs: 0 };
    }

    const elements: ResolvedElement[] = [];
    let [x, , w] = box;
    const [, y, , h] = box;
    const element = contentElement(content, box);
    const resolved = resolveElement(element, ctx);
    let value = (resolved.text ?? '').trim();
    if (content.source === 'text') {
        value = content.text ?? '';
    } else if (isEmptyInput(content, ctx)) {
        value = '';
    } else if (content.source === 'time' || content.source === 'date' || content.source === 'weekday') {
        value = clockText(content.source, clock.now, clock.lang);
    }
    const shown = `${content.before ?? ''}${value}${content.after ?? ''}`;
    const small = textWidth(shown, 'small');
    const hasIcon = content.kind === 'iconText' && !!content.icon && w > ICON_WIDTH + ICON_GAP && h >= ICON_WIDTH;
    const doubled = content.scroll !== 'always' && fitsDoubled(shown, hasIcon ? w - ICON_WIDTH - ICON_GAP : w, h);
    // a text that always scrolls uses the large font of the device if there is room
    const font = content.scroll === 'always' && h >= 10 ? 'matrix-chunky8x6' : 'small';
    const width = doubled ? small * 2 : textWidth(shown, font);

    let align = area.align;
    if (hasIcon) {
        const offset = ICON_WIDTH + ICON_GAP;
        const free = w - offset - width;
        // icon and text are aligned together
        const start = free <= 0 || align === 'start' ? x : align === 'end' ? x + free : x + Math.floor(free / 2);
        elements.push({
            element: {
                id: `${content.id}-i`,
                type: 'icon',
                box: [start, y + Math.floor((h - ICON_WIDTH) / 2), ICON_WIDTH, ICON_WIDTH],
                source: 'static',
                icon: content.icon ?? '',
            },
            icon: content.icon,
        });
        w -= start - x + offset;
        x = start + offset;
        align = 'start';
    }

    const scrolls = content.scroll === 'always' || (content.scroll !== 'never' && width > w);
    const speed = SCROLL_SPEED[content.speed ?? 'normal'];
    if (shown.trim()) {
        elements.push({
            ...resolved,
            element: {
                ...element,
                box: [x, y, w, h],
                font,
                align: scrolls || width > w ? 'start' : align,
                scroll: scrolls ? 'always' : 'never',
                speed,
                ...(doubled ? { scale: 2 } : {}),
            } as LayoutElement,
            text: shown,
        });
    }
    return {
        elements,
        scrollMs: scrolls ? SCROLL_HOLD_MS + Math.ceil(((width + SCROLL_GAP) / pixelsPerSecond(speed)) * 1000) : 0,
        text: shown,
    };
}

/**
 * Time a content is shown before the next one: the interval of the area, scrolling texts run through completely
 *
 * @param area - the area
 * @param scrollMs - time of one run (0: the text stands still)
 */
export function contentDuration(area: Pick<Area, 'interval'>, scrollMs: number): number {
    const interval = area.interval * 1000;
    return scrollMs > 0 ? Math.ceil(interval / scrollMs) * scrollMs : interval;
}

/** What an area shows and since when (kept by the caller) */
export interface AreaState {
    index: number;
    /** time the content was shown first */
    since: number;
    /** shown text and the time of its last change (undefined: never changed) */
    text?: string;
    changed?: number;
}

export interface Page {
    elements: ResolvedElement[];
    /** time of the next change of a content (undefined: nothing to change) */
    next?: number;
    /** the page waits until its scrolling texts have run through once */
    wait: boolean;
    /** parts the display cannot show (English, for lastError) */
    warnings: string[];
}

/** Content written by a script which has no value (yet) - it is left out as long as the area has other contents */
function isEmptyInput(content: AreaContent, ctx: ValueContext): boolean {
    const value = content.source === 'input' ? ctx.input(content.id) : 0;
    return value === undefined || value === null || value === '';
}

function shorten(value: string, width: number): string {
    let result = value;
    while (result && textWidth(result, 'small') > width) {
        result = [...result].slice(0, -1).join('');
    }
    return result.trimEnd();
}

/**
 * Devices without region layouts scroll one text only, across the whole display: a scrolling text has to fill the
 * display (apart from an icon at its left), all others are shortened to their area
 *
 * @param elements - elements of the page
 * @param width - width of the display
 */
function classicTexts(elements: ResolvedElement[], width: number): { elements: ResolvedElement[]; warnings: string[] } {
    const warnings: string[] = [];
    let scrolling = false;
    const result = elements.map(r => {
        const e = r.element as TextElement;
        if (e.type !== 'text' || !r.text) {
            return r;
        }
        const full = e.box[0] <= ICON_WIDTH + ICON_GAP && e.box[0] + e.box[2] === width;
        if (e.scroll === 'always' && full && !scrolling) {
            scrolling = true;
            return { ...r, element: { ...e, font: 'small' } };
        }
        const text = shorten(r.text, e.box[2]);
        if (text !== r.text.trimEnd()) {
            warnings.push(`"${r.text}" is too long for its area and is cut off`);
        }
        return { ...r, text, element: { ...e, font: 'small', scroll: 'never' as const } };
    });
    return { elements: result, warnings };
}

/**
 * Page of an app at a time: picks the content of each area (and moves on to the next one when its time is over)
 *
 * @param areas - areas of the app
 * @param states - current content of each area (changed by this function)
 * @param options - display, values and time
 * @param options.size - size of the display, e.g. 52x16
 * @param options.regions - the device supports region layouts
 * @param options.ctx - values of the states
 * @param options.now - current time
 * @param options.lang - language of the system
 */
export function resolvePage(
    areas: readonly Area[],
    states: Map<string, AreaState>,
    options: { size: string; regions: boolean; ctx: ValueContext; now: number; lang: string },
): Page {
    const { size, regions, ctx, now, lang } = options;
    const clock = { now: new Date(now), lang };
    const page: Page = { elements: [], wait: false, warnings: [] };
    const later = (time: number): void => {
        page.next = page.next === undefined ? time : Math.min(page.next, time);
    };

    for (const area of visibleAreas(areas, size)) {
        const filled = area.contents.filter(c => !isEmptyInput(c, ctx));
        const contents = filled.length ? filled : area.contents.slice(0, 1);
        const state = states.get(area.id) ?? { index: 0, since: now };
        states.set(area.id, state);
        state.index %= contents.length;

        const [, , , height] = area.places[size].box;
        let resolved = resolveArea(area, contents[state.index], size, ctx, clock);
        if (contents.length > 1 && now >= state.since + contentDuration(area, resolved.scrollMs)) {
            state.index = (state.index + 1) % contents.length;
            state.since = now;
            state.text = undefined;
            state.changed = undefined;
            resolved = resolveArea(area, contents[state.index], size, ctx, clock);
        }
        if (state.text !== undefined && state.text !== resolved.text) {
            // the device starts a changed text again from the beginning
            state.changed = now;
            if (resolved.scrollMs) {
                state.since = now;
            }
        }
        state.text = resolved.text;

        // The page waits for a scrolling text - but not for texts of a rotation or values that change all the time
        let repeat = 0;
        if (resolved.scrollMs && contents.length === 1) {
            const calm = state.changed === undefined ? now : state.changed + resolved.scrollMs;
            if (calm <= now) {
                repeat = 1;
            } else {
                later(calm);
            }
        }
        page.wait ||= repeat > 0;
        if (contents.length > 1) {
            later(state.since + contentDuration(area, resolved.scrollMs));
        }
        if (height < 5 && resolved.text) {
            page.warnings.push(`area "${area.id}" is too low for a text`);
            continue;
        }
        page.elements.push(
            ...resolved.elements.map(r =>
                resolved.scrollMs && r.element.type === 'text' ? { ...r, element: { ...r.element, repeat } } : r,
            ),
        );
    }

    if (usesClock(areas)) {
        later((Math.floor(now / 60_000) + 1) * 60_000);
    }
    if (!regions) {
        const classic = classicTexts(page.elements, Number(size.split('x')[0]));
        page.elements = classic.elements;
        page.warnings.push(...classic.warnings);
        page.wait &&= page.elements.some(r => r.element.type === 'text' && r.element.scroll === 'always');
    }
    return page;
}
