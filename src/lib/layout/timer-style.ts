/**
 * How the time left of a timer is drawn behind the areas of an app: a bar across the whole display or a frame around it
 * which gets shorter. Shared by the adapter and the editor (no imports of Node APIs).
 */
import { encodeGif } from './gif';
import type { DrawCommand } from 'awtrix-ng-api';
import type { Box } from './model';
import type { ResolvedElement } from './resolve';
import type { TimerEntry, TimerOptions, TimerStyle } from './timer';
import { secondsLeft } from './timer';

/** Default colors of each style: while the timer is running and for its last seconds */
export const TIMER_COLORS: Record<'bar' | 'frame', readonly [string, string]> = {
    bar: ['#0A6B30', '#8C1A08'],
    frame: ['#45D483', '#FF3A18'],
};

/** Last seconds of a timer with the other color (at most the last third of the timer) */
export const TIMER_END_SECONDS = 60;

/** Prefix of the animated icons this adapter stores on the devices */
export const RAINBOW_PREFIX = 'ioBrokerRainbow';

/** One round of the rainbow */
const RAINBOW_ROUND_MS = 2640;

/** The style is drawn as a frame */
export function isFrame(style: TimerStyle): boolean {
    return style === 'frame' || style === 'rainbow';
}

/**
 * Name of the icon with the running rainbow frame
 *
 * @param width - width of the display
 * @param height - height of the display
 */
export function rainbowIcon(width: number, height: number): string {
    return `${RAINBOW_PREFIX}${width}x${height}`;
}

/**
 * Pixels of the frame, clockwise from the middle of the upper edge
 *
 * @param width - width of the display
 * @param height - height of the display
 */
export function framePath(width: number, height: number): Array<[number, number]> {
    const path: Array<[number, number]> = [];
    const middle = Math.floor(width / 2);
    for (let x = middle; x < width; x++) {
        path.push([x, 0]);
    }
    for (let y = 1; y < height; y++) {
        path.push([width - 1, y]);
    }
    for (let x = width - 2; x >= 0; x--) {
        path.push([x, height - 1]);
    }
    for (let y = height - 2; y > 0; y--) {
        path.push([0, y]);
    }
    for (let x = 0; x < middle; x++) {
        path.push([x, 0]);
    }
    return path;
}

/**
 * Color of the rainbow
 *
 * @param part - position, 0..1
 */
export function rainbowColor(part: number): [number, number, number] {
    const channel = (offset: number): number => {
        const k = (offset + part * 6) % 6;
        return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1))));
    };
    return [channel(5), channel(3), channel(1)];
}

function hex(color: readonly number[]): string {
    return `#${color.map(c => c.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function dimmed(color: string, factor: number): string {
    return hex([1, 3, 5].map(i => Math.round(parseInt(color.slice(i, i + 2), 16) * factor)));
}

/**
 * Color of each pixel of the rainbow frame, for the preview
 *
 * @param width - width of the display
 * @param height - height of the display
 * @param now - current time
 */
export function rainbowPixels(width: number, height: number, now: number): Array<string | null> {
    const pixels = new Array<string | null>(width * height).fill(null);
    const path = framePath(width, height);
    const shift = (now % RAINBOW_ROUND_MS) / RAINBOW_ROUND_MS;
    path.forEach(([x, y], i) => (pixels[y * width + x] = hex(rainbowColor((i / path.length + 1 - shift) % 1))));
    return pixels;
}

/**
 * Draw commands for pixels of the frame: neighbours are joined
 *
 * @param pixels - positions, one after another along the frame
 * @param color - their color
 */
function runs(pixels: ReadonlyArray<[number, number]>, color: string): DrawCommand[] {
    const commands: Array<[string, number, number, number, number, string]> = [];
    for (const [x, y] of pixels) {
        const last = commands[commands.length - 1];
        if (last) {
            const [, left, top, w, h] = last;
            if (h === 1 && y === top && (x === left + w || x === left - 1)) {
                last[1] = Math.min(left, x);
                last[3]++;
                continue;
            }
            if (w === 1 && x === left && (y === top + h || y === top - 1)) {
                last[2] = Math.min(top, y);
                last[4]++;
                continue;
            }
        }
        commands.push(['rectFill', x, y, 1, 1, color]);
    }
    return commands as unknown as DrawCommand[];
}

/**
 * Elements behind the areas of an app which show the time left of a timer
 *
 * @param timer - the timer (undefined: no timer is running)
 * @param options - settings of the app
 * @param display - size of the page
 * @param display.width - width in pixels
 * @param display.height - height in pixels
 * @param display.regions - the device supports region layouts
 * @param now - current time
 * @param background - background color of the app
 */
export function timerElements(
    timer: TimerEntry | undefined,
    options: TimerOptions,
    display: { width: number; height: number; regions: boolean },
    now: number,
    background?: string,
): ResolvedElement[] {
    const style = options.style ?? 'bar';
    if (!timer || style === 'none') {
        return [];
    }
    const { width, height } = display;
    const box: Box = [0, 0, width, height];
    const draw = (commands: DrawCommand[]): ResolvedElement[] =>
        commands.length ? [{ element: { id: '_timer', type: 'draw', box }, commands }] : [];

    const left = secondsLeft(timer, now);
    const part = Math.min(left / Math.max(timer.duration / 1000, 1), 1);
    const colors = TIMER_COLORS[style === 'bar' ? 'bar' : 'frame'];
    const color =
        left <= Math.min(options.endSeconds ?? TIMER_END_SECONDS, timer.duration / 3000)
            ? (options.endColor ?? colors[1])
            : (options.color ?? colors[0]);

    if (style === 'bar') {
        const length = part * width;
        const full = Math.floor(length + 0.05);
        const rest = length - full;
        const commands: DrawCommand[] = full ? [['rectFill', 0, 0, full, height, color]] : [];
        if (rest > 0.05 && !background) {
            // the last column fades out
            commands.push(['rectFill', full, 0, 1, height, dimmed(color, rest)]);
        }
        return draw(commands);
    }

    // both halves of the frame get shorter at the same time, the last pixels are those in the middle of the lower edge
    const path = framePath(width, height);
    const gone = Math.round((1 - part) * (path.length / 2));
    if (style === 'frame') {
        return draw(runs(path.slice(gone, path.length - gone), color));
    }
    if (!display.regions) {
        // icons cover everything on these devices: the rainbow is drawn and moves on with each transfer
        const pixels = rainbowPixels(width, height, now);
        return draw(
            path
                .slice(gone, path.length - gone)
                .flatMap(([x, y]) => runs([[x, y]], pixels[y * width + x] ?? '#000000')),
        );
    }
    const empty = background ?? '#000000';
    return [
        {
            element: { id: '_rainbow', type: 'icon', source: 'static', icon: '', box },
            icon: rainbowIcon(width, height),
        },
        ...draw([
            ...(background ? ([['rectFill', 1, 1, width - 2, height - 2, empty]] as DrawCommand[]) : []),
            ...runs(path.slice(0, gone), empty),
            ...runs(path.slice(path.length - gone), empty),
        ]),
    ];
}

/**
 * Animated GIF of the rainbow which runs around the frame
 *
 * @param width - width of the display
 * @param height - height of the display
 */
export function rainbowGif(width: number, height: number): Uint8Array {
    const path = framePath(width, height);
    // color 0 is the inner part
    const colors = [[0, 0, 0], ...path.map((_, i) => rainbowColor(i / path.length))];
    const step = 2;
    const count = path.length / step;
    const delay = Math.max(Math.round(RAINBOW_ROUND_MS / count / 10), 2);
    const frames = Array.from({ length: count }, (_, frame) => {
        const indexes = new Array<number>(width * height).fill(0);
        path.forEach(([x, y], i) => {
            indexes[y * width + x] = 1 + ((i + path.length - frame * step) % path.length);
        });
        return { indexes, delay };
    });
    return encodeGif(width, height, colors, frames, true);
}
