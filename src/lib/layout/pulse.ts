/**
 * Colons of a time that fade in and out like those of the built-in clock: one second brighter, one second darker, dark
 * at the start of every other second. Each dot is a small animated GIF that is sent with the time every second, so the
 * device fades smoothly and in step with the seconds.
 */
import type { DrawCommand } from 'awtrix-ng-api';
import { encodeGif } from './gif';
import type { Box } from './model';

/** up / down: brighter / darker during this second, loop: both again and again (for pages that are sent once) */
export type Pulse = 'up' | 'down' | 'loop';

const FRAMES = 25;
/** The last picture stays if the next transfer is late (hundredths of a second) */
const HOLD = 200;
const CACHE_SIZE = 50;
const cache = new Map<string, string>();

/**
 * Brightness of the colons
 *
 * @param now - time in ms
 * @returns 0 (dark) to 1
 */
export function pulseLevel(now: number): number {
    return (1 - Math.cos((Math.PI * now) / 1000)) / 2;
}

function rgb(color: string): number[] {
    return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
}

function mix(color: string, background: string, level: number): number[] {
    const from = rgb(background);
    return rgb(color).map((value, i) => Math.round(from[i] + (value - from[i]) * level));
}

/**
 * Color between the background and a color
 *
 * @param color - #RRGGBB
 * @param background - #RRGGBB
 * @param level - 0 (background) to 1
 */
export function pulseColor(color: string, background: string, level: number): string {
    return `#${mix(color, background, level)
        .map(value => value.toString(16).padStart(2, '0'))
        .join('')}`.toUpperCase();
}

/**
 * Single dots of the drawn colons: rows of the same dot are put together
 *
 * @param commands - filled rectangles
 */
export function pulseDots(commands: readonly DrawCommand[]): Array<{ box: Box; color: string }> {
    const dots: Array<{ box: Box; color: string }> = [];
    for (const command of commands) {
        const [, x, y, w, h, color] = command as unknown as [string, number, number, number, number, string];
        const above = dots.find(
            ({ box, color: c }) => box[0] === x && box[2] === w && box[1] + box[3] === y && c === color,
        );
        if (above) {
            above.box[3] += h;
        } else {
            dots.push({ box: [x, y, w, h], color });
        }
    }
    return dots;
}

/**
 * Picture of a fading dot as data URL
 *
 * @param width - width in pixels
 * @param height - height in pixels
 * @param color - #RRGGBB
 * @param background - #RRGGBB
 * @param pulse - direction
 */
export function pulseIcon(width: number, height: number, color: string, background: string, pulse: Pulse): string {
    const key = [width, height, color, background, pulse].join();
    let icon = cache.get(key);
    if (!icon) {
        const count = pulse === 'loop' ? 2 * FRAMES : FRAMES;
        const start = pulse === 'down' ? 1000 : 0;
        const colors = Array.from({ length: count }, (_, i) =>
            mix(color, background, pulseLevel(start + ((i + 0.5) * 1000) / FRAMES)),
        );
        const frames = colors.map((_, i) => ({
            indexes: new Array<number>(width * height).fill(i),
            delay: pulse !== 'loop' && i === count - 1 ? HOLD : 100 / FRAMES,
        }));
        const bytes = encodeGif(width, height, colors, frames, pulse === 'loop');
        icon = `data:image/gif;base64,${btoa(String.fromCharCode(...bytes))}`;
        if (cache.size >= CACHE_SIZE) {
            cache.clear();
        }
        cache.set(key, icon);
    }
    return icon;
}
