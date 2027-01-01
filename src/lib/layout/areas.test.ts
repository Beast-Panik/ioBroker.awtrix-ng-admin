import assert from 'node:assert/strict';
import type { Area, AreaContent, AreaState, Page } from './areas';
import { contentDuration, normalizeAreas, resolveArea, resolvePage, usesClock, visibleAreas } from './areas';
import type { AwtrixDevice } from '../device';
import { clockText } from './clock';
import { AreaPage } from './page';
import { renderRegions } from './render';
import type { ValueContext } from './resolve';

const ctx: ValueContext = {
    state: oid => (oid === 'temp' ? { val: 22.14, unit: '°C' } : undefined),
    input: () => undefined,
    history: () => undefined,
    formatNumber: (value, decimals) => value.toFixed(decimals ?? 2),
};
const clock = { now: new Date(2026, 11, 25, 9, 5), lang: 'de' };

function area(content: Partial<AreaContent>, box: number[] = [0, 0, 52, 8], extra: Partial<Area> = {}): Area {
    return normalizeAreas([
        { id: 'a', interval: 3, contents: [{ id: 'c', ...content }], places: { '52x16': { box } }, ...extra },
    ])[0];
}

describe('layout/areas', () => {
    it('drops invalid areas and contents and keeps ids unique', () => {
        const areas = normalizeAreas([
            { id: 'a', interval: 0, contents: [{ id: 'c' }, { id: 'c' }, { id: 'x y' }], places: { bad: {} } },
            { id: 'a', contents: [] },
            null,
            { id: 'b', contents: [{ id: 'c' }], places: { '32x8': { box: [30, 0, 10, 20], hidden: true } } },
        ]);
        assert.deepEqual(
            areas.map(a => a.id),
            ['a', 'b'],
        );
        assert.equal(areas[0].contents.length, 1);
        assert.equal(areas[0].interval, 2);
        assert.deepEqual(areas[0].places, {});
        assert.equal(areas[1].contents.length, 0);
        assert.deepEqual(areas[1].places['32x8'], { box: [22, 0, 10, 8], hidden: true });
        assert.equal(visibleAreas(areas, '32x8').length, 0);
    });

    it('shows a value with unit, own text around it and the threshold color', () => {
        const a = area({
            source: 'state',
            oid: 'temp',
            decimals: 1,
            before: '100%s ',
            thresholds: { above: { value: 20, color: '#ff0000' } },
        });
        const { elements, scrollMs } = resolveArea(a, a.contents[0], '52x16', ctx, clock);
        assert.equal(elements[0].text, '100%s 22.1 °C');
        assert.equal(elements[0].color, '#FF0000');
        assert.equal(scrollMs, 0);
    });

    it('does not replace placeholders in own texts', () => {
        const a = area({ source: 'text', text: '100%sicher {1}', scroll: 'never' });
        assert.equal(resolveArea(a, a.contents[0], '52x16', ctx, clock).elements[0].text, '100%sicher {1}');
    });

    it('scrolls long texts only, always or never', () => {
        const long = 'Ein ziemlich langer Text';
        for (const [scroll, value, expected] of [
            ['auto', long, 'always'],
            ['auto', 'Hi', 'never'],
            ['always', 'Hi', 'always'],
            ['never', long, 'never'],
        ] as const) {
            const a = area({ source: 'text', text: value, scroll });
            const result = resolveArea(a, a.contents[0], '52x16', ctx, clock);
            assert.equal((result.elements[0].element as { scroll?: string }).scroll, expected, `${scroll} ${value}`);
            assert.equal(result.scrollMs > 0, expected === 'always');
        }
    });

    it('lets a scrolling text run through completely', () => {
        assert.equal(contentDuration({ interval: 3 }, 0), 3000);
        assert.equal(contentDuration({ interval: 3 }, 5000), 5000);
        assert.equal(contentDuration({ interval: 6 }, 5000), 10000);
        const slow = area({ source: 'text', text: 'Text', scroll: 'always', speed: 'slow' });
        const fast = area({ source: 'text', text: 'Text', scroll: 'always', speed: 'fast' });
        const ms = (a: Area): number => resolveArea(a, a.contents[0], '52x16', ctx, clock).scrollMs;
        assert.ok(ms(slow) > ms(fast));
    });

    it('aligns icon and text together within the area', () => {
        const a = area({ kind: 'iconText', icon: '123', source: 'text', text: 'Hi' }, [10, 4, 30, 10]);
        const { elements } = resolveArea(a, a.contents[0], '52x16', ctx, clock);
        assert.equal(elements.length, 2);
        const [icon, label] = elements.map(e => e.element.box);
        assert.equal(label[0], icon[0] + 10);
        assert.equal(label[0] + label[2], 40);
        assert.equal(icon[1], 5);
        assert.ok(icon[0] > 10);
    });

    it('formats time, date and weekday', () => {
        assert.equal(clockText('time', clock.now, 'de'), '09:05');
        assert.equal(clockText('date', clock.now, 'de'), '25.12.');
        assert.equal(clockText('date', clock.now, 'en'), '12/25');
        assert.equal(clockText('weekday', clock.now, 'de'), 'Freitag');
        assert.equal(usesClock([area({ source: 'time' })]), true);
        assert.equal(usesClock([area({ source: 'text' })]), false);
    });

    it('renders the scroll speed into the region of the device', () => {
        const a = area({ source: 'text', text: 'Hallo', scroll: 'always', speed: 'fast' }, [0, 8, 52, 8]);
        const { elements } = resolveArea(a, a.contents[0], '52x16', ctx, clock);
        const { payload } = renderRegions({ key: '52x16', variant: { elements: [] }, dx: 0, dy: 0 }, elements, {
            width: 52,
            height: 16,
            layouts: true,
            fonts: ['small'],
            uppercase: true,
        });
        const region = (payload as unknown as { layout: { regions: Array<Record<string, unknown>> } }).layout
            .regions[0];
        assert.deepEqual(region.scroll, { mode: 'loop', whenFits: 'scroll', speed: 200 });
        assert.equal(region.textCase, 'asTyped');
        assert.deepEqual(region.box, [0, 8, 52, 8]);
    });

    describe('resolvePage', () => {
        const options = { size: '52x16', regions: true, ctx, lang: 'de' };
        const t0 = new Date(2026, 11, 25, 9, 5, 10).getTime();
        const texts = (page: { elements: Array<{ text?: string }> }): Array<string | undefined> =>
            page.elements.map(e => e.text);

        it('moves on to the next content after the interval and starts again', () => {
            const areas = normalizeAreas([
                {
                    id: 'a',
                    interval: 3,
                    contents: [
                        { id: 'c1', source: 'text', text: 'A' },
                        { id: 'c2', source: 'text', text: 'B' },
                    ],
                    places: { '52x16': { box: [0, 0, 52, 8] } },
                },
            ]);
            const states = new Map<string, AreaState>();
            const at = (ms: number): Page => resolvePage(areas, states, { ...options, now: t0 + ms });
            assert.deepEqual(texts(at(0)), ['A']);
            assert.equal(at(1000).next, t0 + 3000);
            assert.deepEqual(texts(at(2999)), ['A']);
            assert.deepEqual(texts(at(3000)), ['B']);
            assert.deepEqual(texts(at(6000)), ['A']);
        });

        it('leaves out contents of scripts without a value', () => {
            const areas = normalizeAreas([
                {
                    id: 'a',
                    interval: 2,
                    contents: [
                        { id: 'x', source: 'input' },
                        { id: 'y', source: 'text', text: 'B' },
                    ],
                    places: { '52x16': { box: [0, 0, 52, 8] } },
                },
            ]);
            let value: unknown = '';
            const live: ValueContext = { ...ctx, input: () => value };
            const states = new Map<string, AreaState>();
            const at = (ms: number): Page => resolvePage(areas, states, { ...options, ctx: live, now: t0 + ms });
            assert.deepEqual(texts(at(0)), ['B']);
            assert.deepEqual(texts(at(2000)), ['B']);
            value = 'neu';
            assert.deepEqual([texts(at(4000)), texts(at(6000))].flat().sort(), ['B', 'neu']);
        });

        it('lets each area change on its own', () => {
            const make = (id: string, interval: number): unknown => ({
                id,
                interval,
                contents: ['1', '2'].map(n => ({ id: id + n, source: 'text', text: id + n })),
                places: { '52x16': { box: [0, id === 'a' ? 0 : 8, 52, 8] } },
            });
            const areas = normalizeAreas([make('a', 2), make('b', 5)]);
            const states = new Map<string, AreaState>();
            const at = (ms: number): Page => resolvePage(areas, states, { ...options, now: t0 + ms });
            at(0);
            assert.deepEqual(texts(at(2000)), ['a2', 'b1']);
            assert.deepEqual(texts(at(4000)), ['a1', 'b1']);
            assert.deepEqual(texts(at(5000)), ['a1', 'b2']);
        });

        it('waits for a scrolling text, but not while its value changes', () => {
            let value = 'Ein ziemlich langer Text';
            const live: ValueContext = { ...ctx, state: () => ({ val: value }) };
            const areas = [area({ source: 'state', oid: 'x' })];
            const states = new Map<string, AreaState>();
            const at = (ms: number): Page => resolvePage(areas, states, { ...options, ctx: live, now: t0 + ms });
            assert.equal(at(0).wait, true);
            value += ' neu';
            const changed = at(1000);
            assert.equal(changed.wait, false);
            assert.ok(changed.next! > t0 + 1000);
            assert.equal(at(changed.next! - t0).wait, true);
        });

        it('shows "--" instead of an outdated value until the state is written again', async () => {
            const MINUTE = 60_000;
            const content = {
                source: 'state',
                oid: 'x',
                unit: false,
                after: '°',
                decimals: 1,
                color: '#FF0000',
                maxAge: 180,
                thresholds: { below: { value: 5, color: '#0000FF' } },
            } as const;
            const start = Date.now() - 200 * MINUTE;
            const objects = { type: 'state', common: {} };
            const device = {
                getForeignObjectAsync: () => Promise.resolve(objects),
                getForeignStateAsync: () => Promise.resolve({ val: 4.87, ts: start }),
            } as unknown as AwtrixDevice;
            const a = area(content);
            const page = new AreaPage(device, [a]);
            await page.binding.init(false);
            const at = (now: number): Page =>
                resolvePage([a], new Map(), {
                    ...options,
                    ctx: page.binding.context(undefined, ctx.formatNumber.bind(ctx)),
                    now,
                });
            const shown = (now: number): unknown[] => at(now).elements.flatMap(r => [r.text, r.color]);

            assert.deepEqual(shown(start + 179 * MINUTE), ['4.9°', '#0000FF']);
            assert.equal(at(start + 179 * MINUTE).next, start + 180 * MINUTE);
            assert.deepEqual(shown(start + 180 * MINUTE), ['--', '#FF0000']);
            assert.equal(at(start + 180 * MINUTE).next, undefined);

            // the same value again: shown again
            const now = Date.now();
            const state = (val: number, ts: number): ioBroker.State => ({ val, ts, lc: ts, ack: true, from: '' });
            assert.equal(page.stateChanged('x', state(4.87, now)), true);
            assert.deepEqual(shown(now), ['4.9°', '#0000FF']);
            assert.equal(page.stateChanged('x', state(4.87, now + 1)), false);
            assert.equal(page.stateChanged('x', state(5.2, now + 2)), true);

            assert.equal(area({ source: 'state', oid: 'x' }).contents[0].maxAge, undefined);
            assert.equal(area({ source: 'text', text: 'a', maxAge: 5 }).contents[0].maxAge, undefined);
            assert.equal(area({ source: 'state', oid: 'x', maxAge: 1e9 }).contents[0].maxAge, 10_080);
        });

        it('transfers a clock every minute', () => {
            const page = resolvePage([area({ source: 'time' })], new Map(), { ...options, now: t0 });
            assert.equal(page.next, new Date(2026, 11, 25, 9, 6).getTime());
        });

        it('draws short texts in high areas with doubled pixels', () => {
            const page = resolvePage([area({ source: 'time' }, [0, 0, 52, 10])], new Map(), { ...options, now: t0 });
            assert.equal((page.elements[0].element as { scale?: number }).scale, 2);
            const { payload } = renderRegions(
                { key: '52x16', variant: { elements: [] }, dx: 0, dy: 0 },
                page.elements,
                { width: 52, height: 16, layouts: true, fonts: [], uppercase: true },
            );
            const region = (payload as unknown as { layout: { regions: Array<{ draw: number[][] }> } }).layout
                .regions[0];
            for (const [, x, y, w, h] of region.draw) {
                assert.ok(x >= 0 && y >= 0 && x + w <= 52 && y + h <= 10, `${x},${y},${w},${h}`);
            }
        });

        it('small displays: one text across the display scrolls, the others are cut off', () => {
            const long = { source: 'text', text: 'Ein ziemlich langer Text' };
            const areas = normalizeAreas([
                { id: 'a', contents: [{ id: 'a1', ...long }], places: { '32x8': { box: [0, 0, 32, 8] } } },
            ]);
            const full = resolvePage(areas, new Map(), { ...options, size: '32x8', regions: false, now: t0 });
            assert.equal((full.elements[0].element as { scroll?: string }).scroll, 'always');
            assert.equal(full.wait, true);
            areas[0].places['32x8'].box = [17, 0, 15, 8];
            const half = resolvePage(areas, new Map(), { ...options, size: '32x8', regions: false, now: t0 });
            assert.equal((half.elements[0].element as { scroll?: string }).scroll, 'never');
            assert.equal(half.wait, false);
            assert.equal(half.warnings.length, 1);
            assert.ok(long.text.startsWith(half.elements[0].text!));
        });
    });
});
