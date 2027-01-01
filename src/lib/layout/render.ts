/**
 * Turns a resolved layout variant into the payload of the device:
 * - devices with region layouts (TC002): a region layout, one region per element
 * - devices without (TC001 and other ESP32): a classic app - still texts, progress bars, charts and shapes as draw
 *   commands, icons at absolute positions, one scrolling main text
 */
import type { AppPayload, ClassicAppPayload, DrawCommand, NativeLayout, NativeRegion } from 'awtrix-ng-api';
import type { Align, AppLayout, Box, LayoutVariant, TextCase } from './model';
import { MAX_ELEMENTS, parseSizeKey, sizeKey } from './model';
import { pulseDots, pulseIcon } from './pulse';
import type { ResolvedElement, TextPiece } from './resolve';
import { textWidth, fontMetrics } from './fonts';
import { glyphRows } from './glyphs';

/** What the renderer needs to know about the display of a device */
export interface DisplayInfo {
    width: number;
    height: number;
    /** region layouts are supported (TC002) */
    layouts: boolean;
    /** fonts of the device (empty: unknown) */
    fonts: string[];
    /** global setting "uppercase" of the device */
    uppercase: boolean;
}

export interface PickedVariant {
    key: string;
    variant: LayoutVariant;
    /** offset of the boxes (a smaller variant is centered) */
    dx: number;
    dy: number;
}

/**
 * Variant for the display: the one of the same size, else the largest smaller one, centered
 *
 * @param layout - normalized layout
 * @param display - display of the device
 */
export function pickVariant(
    layout: AppLayout,
    display: Pick<DisplayInfo, 'width' | 'height'>,
): PickedVariant | undefined {
    const exact = layout.variants[sizeKey(display.width, display.height)];
    if (exact) {
        return { key: sizeKey(display.width, display.height), variant: exact, dx: 0, dy: 0 };
    }

    let best: { key: string; width: number; height: number } | undefined;
    for (const key of Object.keys(layout.variants)) {
        const size = parseSizeKey(key);
        if (!size || size.width > display.width || size.height > display.height) {
            continue;
        }
        if (!best || size.width * size.height > best.width * best.height) {
            best = { key, ...size };
        }
    }
    if (!best) {
        return undefined;
    }
    return {
        key: best.key,
        variant: layout.variants[best.key],
        dx: Math.floor((display.width - best.width) / 2),
        dy: Math.floor((display.height - best.height) / 2),
    };
}

export interface RenderResult {
    payload: AppPayload;
    /** parts of the layout the device cannot show (English, for the log and lastError) */
    warnings: string[];
}

/**
 * The text can be drawn with doubled pixels: all characters are known and it fits into the box
 *
 * @param text - text to show
 * @param width - width of the box
 * @param height - height of the box
 */
export function fitsDoubled(text: string, width: number, height: number): boolean {
    return (
        height >= fontMetrics('small').capHeight * 2 &&
        textWidth(text, 'small') * 2 <= width &&
        [...text].every(char => char === ' ' || !!glyphRows('small', char)?.length)
    );
}

/**
 * Draw commands of a text in the font "small" with doubled pixels, relative to its box (one command per run of pixels)
 *
 * @param box - box of the text
 * @param text - text to show
 * @param color - color of the text
 * @param align - horizontal alignment
 */
export function doubledTextCommands(box: Box, text: string, color: string, align: Align): DrawCommand[] {
    const metrics = fontMetrics('small');
    const free = box[2] - textWidth(text, 'small') * 2;
    let x = align === 'start' ? 0 : align === 'end' ? free : Math.floor(free / 2);
    const top = Math.floor((box[3] - metrics.capHeight * 2) / 2);
    const commands: DrawCommand[] = [];
    for (const char of text) {
        (glyphRows('small', char) ?? []).forEach((bits, row) => {
            for (let column = 0; column < 8; column++) {
                let length = 0;
                while ((bits >> (column + length)) & 1) {
                    length++;
                }
                if (length) {
                    // row 0 of a glyph is above the capital letters
                    commands.push(['rectFill', x + column * 2, top + (row - 1) * 2, length * 2, 2, color]);
                    column += length;
                }
            }
        });
        x += (metrics.widths[char] ?? metrics.defaultWidth) * 2;
    }
    return commands;
}

/** Maximum length of a text (the device allows 8192 bytes for all texts of a layout) */
const MAX_TEXT_LENGTH = 400;

/**
 * Shortens the pieces of a text
 *
 * @param pieces - pieces of the text
 * @param length - number of characters to keep
 */
export function cutPieces(pieces: readonly TextPiece[], length: number): TextPiece[] {
    let left = length;
    return pieces.flatMap(piece => {
        const text = piece.text.slice(0, left);
        left -= text.length;
        return text ? [{ ...piece, text }] : [];
    });
}

function applyCase(text: string, textCase: TextCase | undefined, uppercase: boolean): string {
    const upper = textCase === 'upper' || ((textCase ?? 'inherit') === 'inherit' && uppercase);
    return upper ? text.toUpperCase() : text;
}

function moved(box: Box, dx: number, dy: number): Box {
    return [box[0] + dx, box[1] + dy, box[2], box[3]];
}

/**
 * Value range of a chart: the fixed range of the element, else the range of the values (bars keep the lowest value
 * visible with at least one pixel)
 *
 * @param values - chart values
 * @param height - height of the chart in pixels
 * @param type - line or bar
 * @param fixed - fixed range of the element
 * @param fixed.min - lower bound
 * @param fixed.max - upper bound
 */
export function chartRange(
    values: number[],
    height: number,
    type: 'line' | 'bar',
    fixed?: { min?: number; max?: number },
): { min: number; max: number } {
    if (fixed && fixed.min !== undefined && fixed.max !== undefined && fixed.min < fixed.max) {
        return { min: fixed.min, max: fixed.max };
    }
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
        min -= 1;
        max += 1;
    }
    if (type === 'bar') {
        min -= (max - min) / Math.max(height, 1);
    }
    return { min: Math.floor(min), max: Math.ceil(max) };
}

/** Number of chart values for the width of the box */
function chartValues(values: number[], width: number, type: 'line' | 'bar', count?: number): number[] {
    const limit = Math.min(count ?? (type === 'bar' ? Math.ceil(width / 2) : width), width, 128);
    return values.slice(-limit).map(v => Math.round(v));
}

// ---------------------------------------------------------------------------------------------------------------------
// Region layout (TC002)
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Region layout for devices with region layouts
 *
 * @param picked - variant and offset
 * @param resolved - resolved elements of the variant (same order)
 * @param display - display of the device
 */
export function renderRegions(picked: PickedVariant, resolved: ResolvedElement[], display: DisplayInfo): RenderResult {
    const warnings: string[] = [];
    const regions: NativeRegion[] = [];
    const pulses: ResolvedElement[] = [];

    for (const r of resolved) {
        const e = r.element;
        const box = moved(e.box, picked.dx, picked.dy);
        switch (e.type) {
            case 'text': {
                const text = (r.text ?? '').slice(0, MAX_TEXT_LENGTH);
                if (!text.trim()) {
                    break;
                }
                if (e.scale === 2) {
                    regions.push({
                        id: e.id,
                        box,
                        draw: doubledTextCommands(box, text, r.color ?? '#FFFFFF', e.align ?? 'start'),
                    });
                    break;
                }
                const region: Record<string, unknown> = {
                    id: e.id,
                    box,
                    text: r.pieces ? cutPieces(r.pieces, MAX_TEXT_LENGTH) : text,
                    color: r.color,
                    align: e.align ?? 'start',
                    valign: e.valign ?? 'center',
                    textCase: e.textCase ?? 'inherit',
                };
                if (e.font) {
                    if (display.fonts.length && !display.fonts.includes(e.font)) {
                        warnings.push(`text "${e.id}": font "${e.font}" is not available - using the default font`);
                    } else {
                        region.font = e.font;
                    }
                }
                if (e.scroll === 'never') {
                    region.scroll = 'static';
                } else if (e.scroll === 'always') {
                    region.scroll = { mode: 'loop', whenFits: 'scroll', ...(e.speed ? { speed: e.speed } : {}) };
                }
                if (e.repeat !== undefined) {
                    region.repeat = e.repeat;
                }
                regions.push(region as unknown as NativeRegion);
                break;
            }
            case 'icon':
                if (r.icon) {
                    regions.push({ id: e.id, box, icon: r.icon });
                }
                break;
            case 'progress':
                if (r.percent !== undefined) {
                    const region: Record<string, unknown> = {
                        id: e.id,
                        box,
                        progress: Math.round(r.percent),
                        color: r.color,
                    };
                    if (e.trackColor) {
                        region.trackColor = e.trackColor;
                    }
                    regions.push(region as unknown as NativeRegion);
                }
                break;
            case 'chart': {
                if (!r.values?.length) {
                    break;
                }
                const values = chartValues(r.values, box[2], e.chartType, e.count);
                const range = chartRange(values, box[3], e.chartType, e);
                regions.push({
                    id: e.id,
                    box,
                    color: r.color,
                    chart: { values, type: e.chartType, min: range.min, max: range.max },
                });
                break;
            }
            case 'draw':
                if (r.commands?.length && r.pulse) {
                    pulses.push({ ...r, element: { ...e, box } });
                } else if (r.commands?.length) {
                    regions.push({ id: e.id, box, draw: r.commands });
                }
                break;
            case 'rect':
            case 'line': {
                const [, , w, h] = box;
                const draw: DrawCommand[] =
                    e.type === 'rect'
                        ? [[e.fill ? 'rectFill' : 'rect', 0, 0, w, h, r.color ?? '#FFFFFF']]
                        : [e.flip ? ['line', w - 1, 0, 0, h - 1, r.color] : ['line', 0, 0, w - 1, h - 1, r.color]];
                regions.push({ id: e.id, box, draw });
                break;
            }
        }
    }

    for (const { element, commands, pulse } of pulses) {
        const [x, y] = element.box;
        const dots = pulseDots(commands!);
        if (regions.length + dots.length <= MAX_ELEMENTS) {
            // one picture for each dot: pictures have no transparent pixels
            dots.forEach(({ box: [dx, dy, w, h], color }, i) =>
                regions.push({
                    id: `${element.id}${i}`,
                    box: [x + dx, y + dy, w, h],
                    icon: pulseIcon(w, h, color, picked.variant.background ?? '#000000', pulse!),
                }),
            );
        } else if (pulse !== 'down' && regions.length < MAX_ELEMENTS) {
            regions.push({ id: element.id, box: element.box, draw: commands! });
        }
    }

    const layout: Record<string, unknown> = { version: 1, regions };
    if (picked.variant.effect) {
        layout.effect = picked.variant.effect;
    } else if (picked.variant.background) {
        layout.backgroundColor = picked.variant.background;
    }
    if (picked.variant.overlay) {
        layout.overlay = picked.variant.overlay;
    }

    // a layout needs at least one region
    if (!regions.length) {
        regions.push({ id: '_empty', box: [0, 0, 1, 1], draw: [] } as unknown as NativeRegion);
    }

    return { payload: { layout: layout as unknown as NativeLayout }, warnings };
}

// ---------------------------------------------------------------------------------------------------------------------
// Classic app with draw commands (TC001, ESP32)
// ---------------------------------------------------------------------------------------------------------------------

/** Placed icons of a classic page (in addition to the main icon) */
const MAX_PLACED_ICONS = 4;

/**
 * Draw commands of a progress bar: track and filled part (horizontal, vertical from the bottom if higher than wide)
 *
 * @param box - box of the bar
 * @param percent - 0..100
 * @param color - color of the filled part
 * @param trackColor - color of the track
 */
export function progressCommands(box: Box, percent: number, color: string, trackColor: string): DrawCommand[] {
    const [x, y, w, h] = box;
    const commands: DrawCommand[] = [['rectFill', x, y, w, h, trackColor]];
    if (h > w) {
        const filled = Math.round((h * percent) / 100);
        if (filled > 0) {
            commands.push(['rectFill', x, y + h - filled, w, filled, color]);
        }
    } else {
        const filled = Math.round((w * percent) / 100);
        if (filled > 0) {
            commands.push(['rectFill', x, y, filled, h, color]);
        }
    }
    return commands;
}

/**
 * Draw commands of a chart in its box
 *
 * @param box - box of the chart
 * @param values - chart values
 * @param type - line or bar
 * @param color - color of the line / bars
 * @param fixed - fixed range
 * @param fixed.min - lower bound
 * @param fixed.max - upper bound
 * @param count - number of values
 */
export function chartCommands(
    box: Box,
    values: number[],
    type: 'line' | 'bar',
    color: string,
    fixed?: { min?: number; max?: number },
    count?: number,
): DrawCommand[] {
    const [x, y, w, h] = box;
    const data = chartValues(values, w, type, count);
    if (!data.length) {
        return [];
    }
    const { min, max } = chartRange(data, h, type, fixed);
    const scale = (v: number): number => Math.round(((Math.min(Math.max(v, min), max) - min) / (max - min)) * (h - 1));
    const commands: DrawCommand[] = [];

    if (type === 'bar') {
        const slot = Math.max(Math.floor(w / data.length), 1);
        const barWidth = slot > 1 ? slot - 1 : 1;
        data.forEach((v, i) => {
            const barHeight = scale(v) + 1;
            commands.push(['rectFill', x + i * slot, y + h - barHeight, barWidth, barHeight, color]);
        });
    } else if (data.length === 1) {
        commands.push(['pixel', x, y + h - 1 - scale(data[0]), color]);
    } else {
        let prev: [number, number] | undefined;
        data.forEach((v, i) => {
            const point: [number, number] = [x + Math.round((i * (w - 1)) / (data.length - 1)), y + h - 1 - scale(v)];
            if (prev) {
                commands.push(['line', prev[0], prev[1], point[0], point[1], color]);
            }
            prev = point;
        });
    }
    return commands;
}

/**
 * Draw commands of a still text in its box (alignment with the measured widths of the font)
 *
 * @param box - box of the text
 * @param text - text (case already applied)
 * @param color - text color
 * @param font - font of the page
 * @param align - horizontal alignment
 * @param valign - vertical alignment
 */
export function textCommands(
    box: Box,
    text: string,
    color: string,
    font: string,
    align: 'start' | 'center' | 'end',
    valign: 'start' | 'center' | 'end',
): { commands: DrawCommand[]; width: number } {
    const [x, y, w, h] = box;
    const metrics = fontMetrics(font);
    const width = textWidth(text, font);
    let left = x;
    if (align === 'center') {
        left = x + Math.floor((w - width) / 2);
    } else if (align === 'end') {
        left = x + w - width;
    }
    let top = y;
    if (valign === 'center') {
        top = y + Math.floor((h - metrics.capHeight) / 2);
    } else if (valign === 'end') {
        top = y + h - metrics.capHeight;
    }
    // large fonts draw one row above y
    return { commands: [['text', Math.max(left, x), top + metrics.above, text, color]], width };
}

/**
 * Classic app for devices without region layouts
 *
 * @param picked - variant and offset
 * @param resolved - resolved elements of the variant (same order)
 * @param display - display of the device
 */
export function renderClassic(picked: PickedVariant, resolved: ResolvedElement[], display: DisplayInfo): RenderResult {
    const warnings: string[] = [];
    const payload: ClassicAppPayload = { text: '' };
    const draw: DrawCommand[] = [];
    const icons: Array<{ icon: string; x: number; y: number }> = [];

    let font = picked.variant.font || 'small';
    if (display.fonts.length && !display.fonts.includes(font)) {
        warnings.push(`font "${font}" is not available - using the default font`);
        font = 'small';
    }
    if (font !== 'small') {
        payload.font = font;
    }

    const mainText = resolved.find(r => r.element.type === 'text' && r.element.scroll === 'always' && r.text?.trim());
    let mainIconUsed = false;

    for (const r of resolved) {
        const e = r.element;
        const box = moved(e.box, picked.dx, picked.dy);
        switch (e.type) {
            case 'text': {
                if (r === mainText) {
                    payload.text = r.pieces
                        ? cutPieces(r.pieces, MAX_TEXT_LENGTH)
                        : (r.text ?? '').slice(0, MAX_TEXT_LENGTH);
                    payload.textColor = r.color;
                    payload.textCase = e.textCase ?? 'inherit';
                    break;
                }
                const text = applyCase((r.text ?? '').slice(0, MAX_TEXT_LENGTH), e.textCase, display.uppercase);
                if (!text.trim()) {
                    break;
                }
                if (e.scroll === 'always') {
                    warnings.push(`text "${e.id}": just one scrolling text is possible - shown still`);
                }
                const { commands, width } = textCommands(
                    box,
                    text,
                    r.color ?? '#FFFFFF',
                    font,
                    e.align ?? 'start',
                    e.valign ?? 'center',
                );
                if (width > box[2]) {
                    warnings.push(`text "${e.id}" is wider than its box (${width} > ${box[2]} pixels)`);
                }
                draw.push(...commands);
                break;
            }
            case 'icon':
                if (!r.icon) {
                    break;
                }
                // an icon at the left edge is the main icon if there is a main text (the text starts after it)
                if (mainText && !mainIconUsed && box[0] === 0) {
                    payload.icon = r.icon;
                    mainIconUsed = true;
                } else if (icons.length < MAX_PLACED_ICONS) {
                    icons.push({ icon: r.icon, x: box[0], y: box[1] });
                } else {
                    warnings.push(`icon "${e.id}": at most ${MAX_PLACED_ICONS} placed icons are possible`);
                }
                break;
            case 'progress':
                if (r.percent !== undefined) {
                    draw.push(...progressCommands(box, r.percent, r.color ?? '#00FF00', e.trackColor ?? '#202020'));
                }
                break;
            case 'chart':
                if (r.values?.length) {
                    draw.push(...chartCommands(box, r.values, e.chartType, r.color ?? '#FF0000', e, e.count));
                }
                break;
            case 'draw':
                // no fading without regions: visible every other second
                for (const command of r.pulse === 'down' ? [] : (r.commands ?? [])) {
                    const [op, x, y, ...rest] = command as [string, number, number, ...unknown[]];
                    draw.push([op, x + box[0], y + box[1], ...rest] as unknown as DrawCommand);
                }
                break;
            case 'rect': {
                const [x, y, w, h] = box;
                draw.push([e.fill ? 'rectFill' : 'rect', x, y, w, h, r.color ?? '#FFFFFF']);
                break;
            }
            case 'line': {
                const [x, y, w, h] = box;
                draw.push(
                    e.flip
                        ? ['line', x + w - 1, y, x, y + h - 1, r.color ?? '#FFFFFF']
                        : ['line', x, y, x + w - 1, y + h - 1, r.color ?? '#FFFFFF'],
                );
                break;
            }
        }
    }

    if (draw.length) {
        payload.draw = draw;
    }
    if (icons.length) {
        payload.icons = icons;
    }
    if (picked.variant.effect) {
        payload.effect = picked.variant.effect;
    } else if (picked.variant.background) {
        payload.backgroundColor = picked.variant.background;
    }
    if (picked.variant.overlay) {
        payload.overlay = picked.variant.overlay;
    }
    if (mainText) {
        const speed = mainText.element.type === 'text' ? mainText.element.speed : undefined;
        payload.scroll = { mode: 'loop', whenFits: 'scroll', ...(speed ? { speed } : {}) };
        if (resolved[0].element.id === '_timer') {
            // the bar or frame of a timer is behind the text
            payload.textInFront = true;
        }
    }

    return { payload, warnings };
}

/**
 * Payload of the layout for a device: region layout or classic app
 *
 * @param picked - variant and offset
 * @param resolved - resolved elements of the variant (same order)
 * @param display - display of the device
 */
export function renderLayout(picked: PickedVariant, resolved: ResolvedElement[], display: DisplayInfo): RenderResult {
    return display.layouts ? renderRegions(picked, resolved, display) : renderClassic(picked, resolved, display);
}
