import assert from 'node:assert/strict';
import type { Area, AreaContent } from './areas';
import { clockText, contentDuration, normalizeAreas, resolveArea, usesClock, visibleAreas } from './areas';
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
});
