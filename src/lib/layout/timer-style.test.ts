import assert from 'node:assert/strict';
import { normalizeAreas, resolvePage } from './areas';
import type { LayoutVariant } from './model';
import { pagePixels } from './pixels';
import { renderLayout } from './render';
import type { ValueContext } from './resolve';
import type { TimerEntry, TimerOptions } from './timer';
import { normalizeTimerOptions } from './timer';
import { framePath, rainbowGif, rainbowIcon, rainbowPixels, timerElements } from './timer-style';

const NOW = 1_800_000_000_000;
const TC002 = { width: 52, height: 16, regions: true };
const TC001 = { width: 32, height: 8, regions: false };

const timer = (seconds: number, duration = 600): TimerEntry => ({
    id: 't',
    end: NOW + seconds * 1000,
    duration: duration * 1000,
    device: '',
});

/** Lit pixels behind the areas */
function lit(shown: TimerEntry, options: TimerOptions, display = TC002): Array<[number, number, string]> {
    const { width, height } = display;
    const pixels = pagePixels(timerElements(shown, options, display, NOW), width, height, {
        icon: () => ({ width, height, pixels: rainbowPixels(width, height, NOW) }),
        elapsed: () => 0,
    });
    return pixels.flatMap((color, i) =>
        color && color !== '#000000' ? [[i % width, Math.floor(i / width), color] as [number, number, string]] : [],
    );
}

describe('timer styles', () => {
    it('shows the large bar by default', () => {
        const full = lit(timer(600), {});
        assert.equal(full.length, 52 * 16);
        assert.deepEqual([...new Set(full.map(p => p[2]))], ['#0A6B30']);

        const half = lit(timer(300), {});
        assert.equal(half.length, 26 * 16);
        assert.ok(half.every(([x]) => x < 26));
        assert.deepEqual(timerElements(undefined, {}, TC002, NOW), []);
        assert.deepEqual(timerElements(timer(300), { style: 'none' }, TC002, NOW), []);
        assert.deepEqual(lit(timer(0), {}), []);
    });

    it('changes the color for the last seconds', () => {
        const color = (left: number, options: TimerOptions, duration = 600): string =>
            lit(timer(left, duration), options)[0][2];
        assert.equal(color(61, {}), '#0A6B30');
        assert.equal(color(60, {}), '#8C1A08');
        assert.equal(color(20, { endSeconds: 10, color: '#112233' }), '#112233');
        assert.equal(color(90, { endSeconds: 100, endColor: '#445566' }), '#445566');
        assert.equal(color(30, { endSeconds: 0 }), '#0A6B30');
        // at most the last third
        assert.equal(color(11, {}, 30), '#0A6B30');
        assert.equal(color(10, {}, 30), '#8C1A08');
    });

    it('draws a frame that gets shorter on both sides', () => {
        for (const display of [TC002, TC001]) {
            const { width, height } = display;
            const total = 2 * width + 2 * height - 4;
            assert.equal(new Set(framePath(width, height).map(String)).size, total);
            for (const style of ['frame', 'rainbow'] as const) {
                assert.equal(lit(timer(600), { style }, display).length, total);
                for (const left of [500, 300, 100, 20]) {
                    const points = new Set(lit(timer(left), { style }, display).map(([x, y]) => `${x},${y}`));
                    assert.ok(Math.abs(points.size - (total * left) / 600) <= 1);
                    for (const point of points) {
                        const [x, y] = point.split(',').map(Number);
                        assert.ok(x === 0 || y === 0 || x === width - 1 || y === height - 1);
                        assert.ok(points.has(`${width - 1 - x},${y}`), `${style} ${left}: ${point}`);
                    }
                }
                // the last pixels are in the middle of the lower edge
                assert.ok(lit(timer(20), { style }, display).every(([, y]) => y === height - 1));
                assert.deepEqual(lit(timer(0), { style }, display), []);
            }
        }
    });

    it('uses an animated icon for the rainbow where regions are supported', () => {
        const [icon, mask] = timerElements(timer(300), { style: 'rainbow' }, TC002, NOW, '#102030');
        assert.equal(icon.icon, rainbowIcon(52, 16));
        assert.ok(mask.commands?.every(command => command[command.length - 1] === '#102030'));
        const [drawn, ...others] = timerElements(timer(300), { style: 'rainbow' }, TC001, NOW);
        assert.equal(drawn.element.type, 'draw');
        assert.equal(others.length, 0);
    });

    it('creates an animated GIF', () => {
        const gif = rainbowGif(52, 16);
        assert.equal(Buffer.from(gif.slice(0, 6)).toString('latin1'), 'GIF89a');
        assert.deepEqual([gif[6], gif[7], gif[8], gif[9]], [52, 0, 16, 0]);
        assert.equal(gif[gif.length - 1], 0x3b);
        assert.ok(gif.length < 20_000);
    });

    it('stays behind the time', () => {
        const areas = normalizeAreas([
            {
                id: 'a1',
                align: 'center',
                contents: [{ id: 'left', source: 'timer' }],
                places: { '52x16': { box: [0, 0, 52, 16] }, '32x8': { box: [0, 0, 32, 8] } },
            },
        ]);
        const shown = timer(300);
        const ctx: ValueContext = {
            state: () => undefined,
            input: () => undefined,
            history: () => undefined,
            formatNumber: value => String(value),
            timer: shown,
        };
        for (const display of [TC002, TC001]) {
            const { width, height, regions } = display;
            const size = `${width}x${height}`;
            const page = resolvePage(areas, new Map(), { size, regions, ctx, now: NOW, lang: 'de' });
            const elements = [...timerElements(shown, {}, display, NOW), ...page.elements];
            const variant = { elements: [] } as LayoutVariant;
            const { payload } = renderLayout({ key: size, variant, dx: 0, dy: 0 }, elements, {
                width,
                height,
                layouts: regions,
                fonts: [],
                uppercase: false,
            });
            const result = payload as unknown as {
                layout?: { regions: Array<{ id: string }> };
                draw?: unknown[][];
            };
            if (regions) {
                assert.deepEqual(
                    result.layout?.regions.map(r => r.id),
                    ['_timer', 'left'],
                );
            } else {
                assert.equal(result.draw?.[0][0], 'rectFill');
                assert.ok(result.draw.length > 1);
            }
        }
    });

    it('checks the settings', () => {
        assert.deepEqual(
            normalizeTimerOptions({ style: 'rainbow', color: '#aabbcc', endColor: 'red', endSeconds: -5 }),
            { style: 'rainbow', color: '#aabbcc', endSeconds: 0 },
        );
        assert.deepEqual(normalizeTimerOptions({ style: 'bar', endSeconds: 'x' }), {});
        assert.deepEqual(normalizeTimerOptions({ style: 'none' }), { style: 'none' });
    });
});
