/// <reference types="mocha" />
import { strict as assert } from 'node:assert';

import type { AppLayout, TextElement } from './model';
import { clampBox, copyVariant, hasLayout, layoutElements, normalizeLayout, parseSizeKey, sizeKey } from './model';
import type { ValueContext } from './resolve';
import { formatValue, matchThreshold, parseChartValues, resolveElement, resolveText, MISSING_VALUE } from './resolve';
import type { DisplayInfo } from './render';
import {
    chartCommands,
    chartRange,
    pickVariant,
    progressCommands,
    renderClassic,
    renderLayout,
    renderRegions,
    textCommands,
} from './render';
import { fontMetrics, textWidth } from './fonts';

const TC001: DisplayInfo = { width: 32, height: 8, layouts: false, fonts: ['small', 'large'], uppercase: false };
const TC002: DisplayInfo = { width: 52, height: 16, layouts: true, fonts: ['small', 'large'], uppercase: true };

function ctx(
    states: Record<string, { val: unknown; unit?: string }> = {},
    extra: Partial<ValueContext> = {},
): ValueContext {
    return {
        state: oid => states[oid],
        input: () => undefined,
        history: () => undefined,
        formatNumber: (value, decimals) => (decimals === undefined ? String(value) : value.toFixed(decimals)),
        ...extra,
    };
}

function text(partial: Partial<TextElement>): TextElement {
    return { id: 't', type: 'text', source: 'static', text: '', box: [0, 0, 32, 8], ...partial };
}

describe('layout model', () => {
    it('sizeKey / parseSizeKey', () => {
        assert.equal(sizeKey(52, 16), '52x16');
        assert.deepEqual(parseSizeKey('32x8'), { width: 32, height: 8 });
        assert.equal(parseSizeKey('32*8'), undefined);
        assert.equal(parseSizeKey('0x8'), undefined);
    });

    it('hasLayout needs a variant with elements or a background', () => {
        assert.equal(hasLayout(undefined), false);
        assert.equal(hasLayout({ version: 1, variants: {} }), false);
        assert.equal(hasLayout({ version: 1, variants: { '32x8': { elements: [] } } }), false);
        assert.equal(hasLayout({ version: 1, variants: { '32x8': { elements: [], background: '#FF0000' } } }), true);
        assert.equal(
            hasLayout({
                version: 1,
                variants: { '32x8': { elements: [{ id: 'a', type: 'rect', box: [0, 0, 1, 1] }] } },
            }),
            true,
        );
    });

    it('clampBox keeps the box inside the display', () => {
        assert.deepEqual(clampBox([30, 6, 10, 10], 32, 8), [22, 0, 10, 8]);
        assert.deepEqual(clampBox([30, 6, 4, 4], 32, 8), [28, 4, 4, 4]);
        assert.deepEqual(clampBox([-3, -1, 0, 0], 32, 8), [0, 0, 1, 1]);
        assert.deepEqual(clampBox('x', 32, 8), [0, 0, 1, 1]);
    });

    it('normalizeLayout drops invalid variants, elements and duplicate ids and cleans values', () => {
        const layout = normalizeLayout({
            variants: {
                '32x8': {
                    background: '#00ff00',
                    effect: '  ',
                    elements: [
                        { id: 'a', type: 'text', box: [0, 0, 40, 8], text: 'x', align: 'middle', color: 'red' },
                        { id: 'a', type: 'rect', box: [0, 0, 1, 1] },
                        { id: 'bad id', type: 'rect', box: [0, 0, 1, 1] },
                        { id: 'b', type: 'unknown', box: [0, 0, 1, 1] },
                        { id: 'c', type: 'chart', box: [0, 0, 8, 8], mode: 'aggregate', step: 0 },
                        {
                            id: 'd',
                            type: 'progress',
                            box: [0, 0, 8, 1],
                            min: 10,
                            max: 5,
                            thresholds: { below: { value: 'x' } },
                        },
                    ],
                },
                big: { elements: [] },
            },
        });
        assert.deepEqual(Object.keys(layout.variants), ['32x8']);
        const v = layout.variants['32x8'];
        assert.equal(v.background, '#00FF00');
        assert.equal(v.effect, undefined);
        assert.deepEqual(
            v.elements.map(e => e.id),
            ['a', 'c', 'd'],
        );
        const a = v.elements[0] as TextElement;
        assert.deepEqual(a.box, [0, 0, 32, 8]);
        assert.equal(a.align, 'start');
        assert.equal(a.color, undefined);
        assert.equal(a.scroll, 'auto');
        const c = v.elements[1];
        assert.equal(c.type === 'chart' && c.step, 3600);
        assert.equal(c.type === 'chart' && c.aggregation, 'average');
        const d = v.elements[2];
        assert.equal(d.type === 'progress' && d.min, undefined);
        assert.equal(d.type === 'progress' && d.thresholds, undefined);
    });

    it('normalizeLayout keeps at most 16 elements', () => {
        const elements = Array.from({ length: 20 }, (_, i) => ({ id: `e${i}`, type: 'rect', box: [0, 0, 1, 1] }));
        assert.equal(normalizeLayout({ variants: { '32x8': { elements } } }).variants['32x8'].elements.length, 16);
    });

    it('layoutElements lists each id once', () => {
        const layout = normalizeLayout({
            variants: {
                '32x8': { elements: [{ id: 'a', type: 'text', box: [0, 0, 1, 1] }] },
                '52x16': {
                    elements: [
                        { id: 'a', type: 'text', box: [0, 0, 1, 1] },
                        { id: 'b', type: 'icon', box: [0, 0, 8, 8] },
                    ],
                },
            },
        });
        assert.deepEqual([...layoutElements(layout).keys()], ['a', 'b']);
    });

    it('copyVariant centers and clamps', () => {
        const copy = copyVariant(
            { elements: [{ id: 'a', type: 'rect', box: [0, 0, 32, 8] }] },
            { width: 32, height: 8 },
            { width: 52, height: 16 },
        );
        assert.deepEqual(copy.elements[0].box, [10, 4, 32, 8]);
        const back = copyVariant(
            { elements: [{ id: 'a', type: 'rect', box: [0, 0, 52, 16] }] },
            { width: 52, height: 16 },
            { width: 32, height: 8 },
        );
        assert.deepEqual(back.elements[0].box, [0, 0, 32, 8]);
    });
});

describe('layout values', () => {
    it('formatValue', () => {
        const c = ctx();
        assert.equal(formatValue(undefined, undefined, c), MISSING_VALUE);
        assert.equal(formatValue(21.456, 1, c), '21.5');
        assert.equal(formatValue(true, undefined, c), 'true');
        assert.equal(formatValue({ a: 1 }, undefined, c), '{"a":1}');
    });

    it('resolveText replaces %s, %u and {n}', () => {
        const c = ctx({ 't.temp': { val: 21.46, unit: '°C' }, 't.hum': { val: 55, unit: '%' } });
        assert.equal(
            resolveText(text({ source: 'state', text: '%s%u', oids: ['t.temp'], decimals: 1 }), c).text,
            '21.5°C',
        );
        const r = resolveText(text({ source: 'state', text: '{1}{u1} {2}{u2}', oids: ['t.temp', 't.hum'] }), c);
        assert.equal(r.text, '21.46°C 55%');
        assert.equal(r.value, 21.46);
        assert.equal(resolveText(text({ source: 'state', text: '%s', oids: ['missing'] }), c).text, MISSING_VALUE);
        assert.equal(resolveText(text({ text: 'Hallo {3}' }), c).text, 'Hallo {3}');
    });

    it('resolveText with source app and input', () => {
        const c = ctx({}, { app: { text: '12 °C', value: 12, unit: '°C' }, input: () => 'from script' });
        assert.equal(resolveText(text({ source: 'app', text: '' }), c).text, '12 °C');
        assert.equal(resolveText(text({ source: 'app', text: 'Out %s' }), c).text, 'Out 12 °C');
        assert.equal(resolveText(text({ source: 'input', text: '' }), c).text, 'from script');
    });

    it('matchThreshold: below wins', () => {
        const th = { below: { value: 0, color: '#0000FF' }, above: { value: 30, color: '#FF0000' } };
        assert.equal(matchThreshold(th, -1)?.color, '#0000FF');
        assert.equal(matchThreshold(th, 31)?.color, '#FF0000');
        assert.equal(matchThreshold(th, 10), undefined);
        assert.equal(matchThreshold(th, undefined), undefined);
    });

    it('parseChartValues', () => {
        assert.deepEqual(parseChartValues('[1,"2",{"val":3}]'), [1, 2, 3]);
        assert.equal(parseChartValues('x'), undefined);
        assert.equal(parseChartValues([]), undefined);
    });

    it('resolveElement: colors, icons, progress, chart', () => {
        const c = ctx(
            { temp: { val: 35 }, icon: { val: 'sun' }, level: { val: 25 } },
            { history: () => [1, 2, 3], app: { icon: 'app', value: 5, color: '#123456' } },
        );
        const t = resolveElement(
            text({
                source: 'state',
                text: '%s',
                oids: ['temp'],
                thresholds: { above: { value: 30, color: '#FF0000' } },
            }),
            c,
        );
        assert.equal(t.color, '#FF0000');
        assert.equal(resolveElement(text({ source: 'app', text: '' }), c).color, '#123456');
        assert.equal(
            resolveElement({ id: 'i', type: 'icon', source: 'state', icon: '', oid: 'icon', box: [0, 0, 8, 8] }, c)
                .icon,
            'sun',
        );
        assert.equal(
            resolveElement(
                {
                    id: 'i',
                    type: 'icon',
                    source: 'static',
                    icon: 'cloud',
                    oid: 'temp',
                    box: [0, 0, 8, 8],
                    thresholds: { above: { value: 30, icon: 'hot' } },
                },
                c,
            ).icon,
            'hot',
        );
        const p = resolveElement(
            { id: 'p', type: 'progress', source: 'state', oid: 'level', min: 0, max: 50, box: [0, 7, 32, 1] },
            c,
        );
        assert.equal(p.percent, 50);
        const ch = resolveElement(
            { id: 'c', type: 'chart', source: 'history', chartType: 'bar', box: [0, 0, 32, 8] },
            c,
        );
        assert.deepEqual(ch.values, [1, 2, 3]);
    });
});

describe('layout fonts', () => {
    it('textWidth with the measured widths', () => {
        // "Hi 19:47" was 25 pixels wide on the device
        assert.equal(textWidth('Hi 19:47', 'small'), 25);
        assert.equal(textWidth('', 'small'), 0);
        assert.equal(textWidth('MiW', 'matrix-chunky8x6'), 17);
        assert.equal(fontMetrics('unknown').capHeight, 5);
        assert.equal(fontMetrics('matrix-light8').defaultWidth, 6);
    });
});

describe('layout rendering', () => {
    const layout: AppLayout = normalizeLayout({
        variants: {
            '32x8': {
                background: '#000000',
                elements: [
                    { id: 'ic', type: 'icon', source: 'static', icon: 'sun', box: [0, 0, 8, 8] },
                    { id: 'tx', type: 'text', source: 'static', text: 'Abc', box: [9, 0, 23, 8], align: 'end' },
                    { id: 'pr', type: 'progress', source: 'static', value: 50, box: [9, 7, 23, 1] },
                ],
            },
        },
    });

    it('pickVariant: exact, centered smaller, none', () => {
        assert.deepEqual([pickVariant(layout, TC001)?.key, pickVariant(layout, TC001)?.dx], ['32x8', 0]);
        const centered = pickVariant(layout, TC002);
        assert.equal(centered?.key, '32x8');
        assert.deepEqual([centered?.dx, centered?.dy], [10, 4]);
        assert.equal(pickVariant(normalizeLayout({ variants: { '52x16': { elements: [] } } }), TC001), undefined);
    });

    it('renderRegions: one region per element, centered', () => {
        const picked = pickVariant(layout, TC002)!;
        const resolved = picked.variant.elements.map(e => resolveElement(e, ctx()));
        const { payload, warnings } = renderRegions(picked, resolved, TC002);
        assert.deepEqual(warnings, []);
        const l = (
            payload as unknown as { layout: { regions: Array<Record<string, unknown>>; backgroundColor: string } }
        ).layout;
        assert.equal(l.backgroundColor, '#000000');
        assert.deepEqual(
            l.regions.map(r => r.id),
            ['ic', 'tx', 'pr'],
        );
        assert.deepEqual(l.regions[0].box, [10, 4, 8, 8]);
        assert.equal(l.regions[0].icon, 'sun');
        assert.equal(l.regions[1].align, 'end');
        assert.equal(l.regions[2].progress, 50);
    });

    it('renderRegions: fonts, scroll, shapes, unknown font warning, empty layout', () => {
        const picked = {
            key: '52x16',
            dx: 0,
            dy: 0,
            variant: normalizeLayout({
                variants: {
                    '52x16': {
                        elements: [
                            { id: 'a', type: 'text', text: 'x', font: 'nope', scroll: 'never', box: [0, 0, 52, 8] },
                            { id: 'b', type: 'text', text: 'y', font: 'large', scroll: 'always', box: [0, 8, 52, 8] },
                            { id: 'c', type: 'line', flip: true, box: [0, 0, 4, 4] },
                        ],
                    },
                },
            }).variants['52x16'],
        };
        const resolved = picked.variant.elements.map(e => resolveElement(e, ctx()));
        const { payload, warnings } = renderRegions(picked, resolved, TC002);
        const regions = (payload as unknown as { layout: { regions: Array<Record<string, unknown>> } }).layout.regions;
        assert.equal(regions[0].font, undefined);
        assert.equal(regions[0].scroll, 'static');
        assert.equal(regions[1].font, 'large');
        assert.deepEqual(regions[1].scroll, { mode: 'loop', whenFits: 'scroll' });
        assert.deepEqual(regions[2].draw, [['line', 3, 0, 0, 3, '#FFFFFF']]);
        assert.equal(warnings.length, 1);

        const empty = renderRegions({ ...picked, variant: { elements: [] } }, [], TC002).payload as unknown as {
            layout: { regions: unknown[] };
        };
        assert.equal(empty.layout.regions.length, 1);
    });

    it('renderClassic: placed icons, aligned draw text, drawn progress', () => {
        const picked = pickVariant(layout, TC001)!;
        const resolved = picked.variant.elements.map(e => resolveElement(e, ctx()));
        const { payload, warnings } = renderClassic(picked, resolved, TC001);
        assert.deepEqual(warnings, []);
        const p = payload as Record<string, any>;
        assert.equal(p.text, '');
        assert.deepEqual(p.icons, [{ icon: 'sun', x: 0, y: 0 }]);
        // "Abc" is 11 pixels wide - aligned to the end of the box 9..31
        assert.deepEqual(p.draw[0], ['text', 21, 1, 'Abc', '#FFFFFF']);
        assert.deepEqual(p.draw[1], ['rectFill', 9, 7, 23, 1, '#202020']);
        assert.deepEqual(p.draw[2], ['rectFill', 9, 7, 12, 1, '#00FF00']);
        assert.equal(p.backgroundColor, '#000000');
    });

    it('renderClassic: main text with main icon, uppercase, warnings', () => {
        const variant = normalizeLayout({
            variants: {
                '32x8': {
                    elements: [
                        { id: 'ic', type: 'icon', icon: 'a', box: [0, 0, 8, 8] },
                        { id: 'run', type: 'text', text: 'long text', scroll: 'always', box: [8, 0, 24, 8] },
                        { id: 'run2', type: 'text', text: 'second', scroll: 'always', box: [8, 0, 24, 8] },
                        { id: 'wide', type: 'text', text: 'much too wide', box: [0, 0, 10, 8] },
                        ...['b', 'c', 'd', 'e', 'f'].map((icon, i) => ({
                            id: `i${i}`,
                            type: 'icon',
                            icon,
                            box: [8 + i, 0, 8, 8],
                        })),
                    ],
                },
            },
        }).variants['32x8'];
        const picked = { key: '32x8', variant, dx: 0, dy: 0 };
        const resolved = variant.elements.map(e => resolveElement(e, ctx()));
        const { payload, warnings } = renderClassic(picked, resolved, { ...TC001, uppercase: true });
        const p = payload as Record<string, any>;
        assert.equal(p.text, 'long text');
        assert.equal(p.icon, 'a');
        assert.equal(p.icons.length, 4);
        assert.deepEqual(p.scroll, { mode: 'loop', whenFits: 'scroll' });
        assert.equal(p.draw[0][3], 'SECOND');
        assert.equal(warnings.length, 3);
    });

    it('renderLayout picks regions or classic', () => {
        const picked = pickVariant(layout, TC001)!;
        const resolved = picked.variant.elements.map(e => resolveElement(e, ctx()));
        assert.ok('layout' in renderLayout(picked, resolved, { ...TC001, layouts: true }).payload);
        assert.ok(!('layout' in renderLayout(picked, resolved, TC001).payload));
    });

    it('textCommands aligns vertically with the cap height', () => {
        assert.deepEqual(textCommands([0, 0, 32, 8], 'A', '#FFFFFF', 'small', 'center', 'center').commands[0], [
            'text',
            14,
            1,
            'A',
            '#FFFFFF',
        ]);
        assert.equal(textCommands([0, 0, 32, 8], 'A', '#FFFFFF', 'small', 'start', 'end').commands[0][2], 3);
        // large fonts: 7 rows, drawn from y - 1
        assert.equal(textCommands([0, 0, 32, 8], 'A', '#FFFFFF', 'large', 'start', 'start').commands[0][2], 1);
        assert.equal(textCommands([0, 0, 32, 8], 'A', '#FFFFFF', 'matrix-chunky8x6', 'start', 'end').commands[0][2], 2);
    });

    it('progressCommands: horizontal and vertical', () => {
        assert.deepEqual(progressCommands([0, 0, 10, 1], 0, '#0F0', '#222'), [['rectFill', 0, 0, 10, 1, '#222']]);
        assert.deepEqual(progressCommands([0, 0, 2, 8], 50, '#0F0', '#222')[1], ['rectFill', 0, 4, 2, 4, '#0F0']);
    });

    it('chartRange and chartCommands', () => {
        assert.deepEqual(chartRange([5, 5], 8, 'line'), { min: 4, max: 6 });
        assert.deepEqual(chartRange([1, 2], 8, 'line', { min: 0, max: 10 }), { min: 0, max: 10 });
        const bars = chartCommands([0, 0, 8, 8], [1, 2, 3, 4], 'bar', '#F00');
        assert.equal(bars.length, 4);
        assert.deepEqual(bars[3], ['rectFill', 6, 0, 1, 8, '#F00']);
        assert.ok(bars.every(b => (b[4] as number) >= 1));
        const line = chartCommands([0, 0, 8, 8], [0, 10], 'line', '#F00', { min: 0, max: 10 });
        assert.deepEqual(line, [['line', 0, 7, 7, 0, '#F00']]);
        assert.deepEqual(chartCommands([0, 0, 8, 8], [3], 'line', '#F00'), [['pixel', 0, 3, '#F00']]);
        assert.deepEqual(chartCommands([0, 0, 8, 8], [], 'line', '#F00'), []);
    });
});
