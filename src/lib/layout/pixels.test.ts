import assert from 'node:assert/strict';
import { SCROLL_GAP, SCROLL_HOLD_MS, normalizeAreas, pixelsPerSecond, resolvePage } from './areas';
import { textWidth } from './fonts';
import type { PixelOptions, Pixels } from './pixels';
import { pagePixels } from './pixels';

describe('layout/pixels', () => {
    const options: PixelOptions = { icon: () => undefined, elapsed: () => 0 };
    const page = (content: Record<string, unknown>, box: number[], size = '52x16'): ReturnType<typeof resolvePage> =>
        resolvePage(
            normalizeAreas([
                { id: 'a', contents: [{ id: 'c', source: 'text', ...content }], places: { [size]: { box } } },
            ]),
            new Map(),
            {
                size,
                regions: size === '52x16',
                ctx: {
                    state: () => ({ val: 50 }),
                    input: () => undefined,
                    history: () => undefined,
                    formatNumber: value => String(value),
                },
                now: 0,
                lang: 'en',
            },
        );
    const lit = (pixels: Pixels, width: number): Array<[number, number]> =>
        pixels.flatMap((c, i) => (c ? [[i % width, Math.floor(i / width)] as [number, number]] : []));

    it('draws texts just inside of their area', () => {
        for (const scroll of ['auto', 'always', 'never']) {
            const { elements } = page({ text: 'Ein langer Text', scroll }, [10, 4, 20, 8]);
            for (let t = 0; t < 9000; t += 700) {
                const points = lit(pagePixels(elements, 52, 16, { ...options, elapsed: () => t }), 52);
                assert.ok(points.every(([x, y]) => x >= 10 && x < 30 && y >= 4 && y < 12));
            }
        }
    });

    it('starts a scrolling text again after a complete run', () => {
        const text = 'Ein langer Text';
        const { elements } = page({ text }, [0, 0, 30, 6]);
        const round = SCROLL_HOLD_MS + ((textWidth(text, 'small') + SCROLL_GAP) / pixelsPerSecond(100)) * 1000;
        const at = (t: number): Pixels => pagePixels(elements, 52, 16, { ...options, elapsed: () => t });
        assert.deepEqual(at(0), at(SCROLL_HOLD_MS - 1));
        assert.notDeepEqual(at(0), at(SCROLL_HOLD_MS + 1000));
        assert.deepEqual(at(0), at(Math.ceil(round)));
    });

    it('draws bars with their value and icons in the middle', () => {
        const bar = lit(
            pagePixels(
                page({ kind: 'progress', source: 'state', oid: 'x', color: '#00FF00' }, [0, 0, 32, 1], '32x8').elements,
                32,
                8,
                options,
            ).map(c => (c === '#00FF00' ? c : null)),
            32,
        );
        assert.equal(bar.length, 16);
        const icon = pagePixels(page({ kind: 'icon', icon: 'x' }, [0, 0, 12, 16]).elements, 52, 16, {
            ...options,
            icon: () => ({ width: 8, height: 8, pixels: new Array<string>(64).fill('#FF0000') }),
        });
        assert.deepEqual(lit(icon, 52)[0], [2, 4]);
    });
});
