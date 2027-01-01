/**
 * Draws the elements of a page as pixels like the clocks do - for the previews of the app editor.
 */
import { SCROLL_GAP, SCROLL_HOLD_MS, pixelsPerSecond } from './areas';
import { fontMetrics, textWidth } from './fonts';
import { glyphRows } from './glyphs';
import type { Align, Box } from './model';
import { pulseColor, pulseDots, pulseLevel } from './pulse';
import { chartCommands, doubledTextCommands, progressCommands, textCommands } from './render';
import type { ResolvedElement } from './resolve';

/** Color of each pixel row by row, null = off */
export type Pixels = Array<string | null>;

export interface IconPixels {
    width: number;
    height: number;
    pixels: Pixels;
}

export interface PixelOptions {
    /** image of an icon (undefined: not loaded or unknown) */
    icon(name: string): IconPixels | undefined;
    /** time an element has been shown for in ms (position of scrolling texts) */
    elapsed(elementId: string): number;
    background?: string;
    /** time in ms: dots fade (undefined: they blink like on devices without region layouts) */
    now?: number;
}

/**
 * Pixels of a page
 *
 * @param elements - elements with their current values
 * @param width - width of the display
 * @param height - height of the display
 * @param options - icons, time and background
 */
export function pagePixels(
    elements: readonly ResolvedElement[],
    width: number,
    height: number,
    options: PixelOptions,
): Pixels {
    const pixels: Pixels = new Array<string | null>(width * height).fill(options.background ?? null);

    for (const r of elements) {
        const e = r.element;
        const [x, y, w, h] = e.box;
        const color = r.color ?? '#FFFFFF';
        const set = (px: number, py: number, value: string | null): void => {
            if (value && px >= x && py >= y && px < x + w && py < y + h && px < width && py < height) {
                pixels[py * width + px] = value;
            }
        };
        const run = (commands: ReadonlyArray<unknown>, dx = 0, dy = 0): void => {
            for (const command of commands) {
                const [op, a, b, c, d, fill] = command as [string, number, number, number, number, string];
                if (op === 'rectFill') {
                    for (let py = b; py < b + d; py++) {
                        for (let px = a; px < a + c; px++) {
                            set(px + dx, py + dy, fill);
                        }
                    }
                } else if (op === 'pixel') {
                    set(a + dx, b + dy, c as unknown as string);
                }
            }
        };

        if (e.type === 'text' && r.text) {
            const align: Align = e.align ?? 'start';
            if (e.scale === 2) {
                run(doubledTextCommands([0, 0, w, h] as Box, r.text, color, align), x, y);
                continue;
            }
            const font = e.font || 'small';
            const [, left, top] = textCommands(e.box, r.text, color, font, align, e.valign ?? 'center')
                .commands[0] as unknown as [string, number, number];
            const length = textWidth(r.text, font) + SCROLL_GAP;
            const starts = [left];
            if (e.scroll === 'always') {
                const speed = pixelsPerSecond(e.speed);
                const round = SCROLL_HOLD_MS + (length / speed) * 1000;
                const offset = Math.floor(
                    (Math.max((options.elapsed(e.id) % round) - SCROLL_HOLD_MS, 0) * speed) / 1000,
                );
                starts[0] = left - offset;
                starts.push(left - offset + length);
            }
            const metrics = fontMetrics(font);
            const chars = (r.pieces ?? [{ text: r.text, color }]).flatMap(piece =>
                [...piece.text].map(char => [char, piece.color]),
            );
            for (const start of starts) {
                let cursor = start;
                for (const [char, charColor] of chars) {
                    const position = cursor;
                    (glyphRows(font, char) ?? []).forEach((bits, row) => {
                        for (let column = 0; bits >> column; column++) {
                            if ((bits >> column) & 1) {
                                set(position + column, top - 1 + row, charColor);
                            }
                        }
                    });
                    cursor += metrics.widths[char] ?? metrics.defaultWidth;
                }
            }
        } else if (e.type === 'draw') {
            if (!r.pulse || (options.now === undefined && r.pulse !== 'down')) {
                run(r.commands ?? [], x, y);
            } else if (options.now !== undefined) {
                const level = pulseLevel(options.now);
                const background = options.background ?? '#000000';
                for (const { box, color: dot } of pulseDots(r.commands ?? [])) {
                    run([['rectFill', ...box, pulseColor(dot, background, level)]], x, y);
                }
            }
        } else if (e.type === 'progress') {
            run(progressCommands(e.box, r.percent ?? 0, color, e.trackColor ?? '#333333'));
        } else if (e.type === 'chart') {
            run(chartCommands(e.box, r.values ?? [], e.chartType, color));
        } else if (e.type === 'icon') {
            const image = options.icon(r.icon ?? '');
            // an icon with a box of its own is centered in it
            const dx = x + Math.floor((w - (image?.width ?? 0)) / 2);
            const dy = y + Math.floor((h - (image?.height ?? 0)) / 2);
            image?.pixels.forEach((value, i) => set(dx + (i % image.width), dy + Math.floor(i / image.width), value));
        }
    }

    return pixels;
}
