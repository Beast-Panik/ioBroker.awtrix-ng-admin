import assert from 'node:assert/strict';
import type { AreaState } from './areas';
import { normalizeAreas, resolvePage, ticks, usesTimer } from './areas';
import { pagePixels } from './pixels';
import type { ValueContext } from './resolve';
import type { TimerEntry } from './timer';
import {
    formatLeft,
    nextTimerChange,
    normalizeTimerOptions,
    parseTimers,
    pickTimer,
    secondsLeft,
    selectTimers,
} from './timer';

const NOW = 1_800_000_000_000;
const ECHO = 'alexa2.0.Echo-Devices.AAA';

const timer = (id: string, seconds: number, more: Partial<TimerEntry> = {}): TimerEntry => ({
    id,
    end: NOW + seconds * 1000,
    duration: 600_000,
    device: ECHO,
    ...more,
});

const context = (shown?: TimerEntry): ValueContext => ({
    state: () => undefined,
    input: () => undefined,
    history: () => undefined,
    formatNumber: value => String(value),
    timer: shown,
});

const page = (contents: unknown[], shown?: TimerEntry, now = NOW, regions = true): ReturnType<typeof resolvePage> =>
    resolvePage(
        normalizeAreas([{ id: 'a1', interval: 5, contents, places: { '52x16': { box: [0, 0, 52, 16] } } }]),
        new Map<string, AreaState>(),
        { size: '52x16', regions, ctx: context(shown), now, lang: 'de' },
    );

describe('timer', () => {
    it('reads the list of alexa2 and ignores invalid entries', () => {
        const list = parseTimers(
            JSON.stringify([
                { id: 'a', triggerTime: NOW + 5000, label: ' Pizza ', durationMillis: 900_000 },
                { id: 'b', triggerTime: NOW + 8000, label: null },
                { id: '', triggerTime: NOW },
                { id: 'c', triggerTime: 'x' },
                null,
            ]),
            ECHO,
            'Küche',
            NOW,
        );
        assert.deepEqual(list, [
            { id: 'a', end: NOW + 5000, duration: 900_000, device: ECHO, label: 'Pizza', deviceName: 'Küche' },
            { id: 'b', end: NOW + 8000, duration: 8000, device: ECHO, deviceName: 'Küche' },
        ]);
        for (const value of [undefined, null, '', '[', '{}', 5]) {
            assert.deepEqual(parseTimers(value, ECHO), []);
        }
    });

    it('selects running timers of the chosen Echos once, the next one first', () => {
        const timers = [
            timer('b', 90),
            timer('a', 30),
            timer('old', -1),
            timer('a', 30),
            timer('x', 5, { device: 'o' }),
        ];
        const ids = (options: object): string[] => selectTimers(timers, options, NOW).map(t => t.id);
        assert.deepEqual(ids({}), ['x', 'a', 'b']);
        assert.deepEqual(ids({ devices: [ECHO] }), ['a', 'b']);
        assert.deepEqual(ids({ devices: [] }), []);
    });

    it('shows several timers in turn or the next one only', () => {
        const timers = [timer('a', 30), timer('b', 90)];
        const start = Math.floor(NOW / 10_000) * 10_000;
        const shown = [0, 4999, 5000, 9999, 10_000].map(ms => pickTimer(timers, {}, start + ms)?.id);
        assert.deepEqual(shown, ['a', 'a', 'b', 'b', 'a']);
        assert.equal(pickTimer(timers, { nextOnly: true }, start + 5000)?.id, 'a');
        assert.equal(pickTimer([], {}, NOW), undefined);
        assert.equal(nextTimerChange(timers, {}, start), start + 5000);
        assert.equal(nextTimerChange(timers, { nextOnly: true }, NOW), NOW + 30_000);
        assert.equal(nextTimerChange([timer('a', 3600)], {}, NOW), NOW + 60_000);
        assert.equal(nextTimerChange([], {}, NOW), undefined);
    });

    it('counts down once per full second', () => {
        const t = { end: NOW + 10_400 };
        assert.deepEqual(
            [0, 999, 1000, 9000, 10_000, 99_000].map(ms => secondsLeft(t, NOW + ms)),
            [10, 10, 9, 1, 0, 0],
        );
        assert.deepEqual([0, 59, 60, 754, 3599, 3600, 36_005].map(formatLeft), [
            '00:00:00',
            '00:00:59',
            '00:01:00',
            '00:12:34',
            '00:59:59',
            '01:00:00',
            '10:00:05',
        ]);
    });

    it('cleans the settings', () => {
        assert.deepEqual(normalizeTimerOptions(undefined), {});
        assert.deepEqual(
            normalizeTimerOptions({ always: 1, hold: true, end: 'x', nextOnly: true, devices: ['a', 5] }),
            {
                hold: true,
                nextOnly: true,
                devices: ['a'],
            },
        );
        assert.deepEqual(normalizeTimerOptions({ end: 'sound' }), { end: 'sound' });
    });

    it('knows contents which change every second', () => {
        const [area] = normalizeAreas([
            {
                id: 'a1',
                contents: [
                    { id: 'c1', source: 'timer' },
                    { id: 'c2', source: 'timer', timerText: 'name' },
                    { id: 'c3', source: 'timer', kind: 'progress' },
                    { id: 'c4', source: 'timer', kind: 'icon' },
                    { id: 'c5', source: 'timer', kind: 'chart', timerText: 'end' },
                    { id: 'c6', source: 'timer', kind: 'sheet', timerText: 'x' },
                ],
                places: {},
            },
        ]);
        assert.deepEqual(area.contents.map(ticks), [true, false, true, false, false, true]);
        assert.equal(area.contents[4].kind, 'text');
        assert.equal(area.contents[5].kind, 'text');
        assert.equal(area.contents[5].timerText, undefined);
        assert.equal(usesTimer([area]), true);
    });

    it('shows time left, name and end of the timer', () => {
        const t = timer('a', 95, { label: 'Pizza', deviceName: 'Küche' });
        const text = (content: object, shown = t): string | undefined =>
            page([{ id: 'c1', source: 'timer', size: 'small', ...content }], shown).elements[0]?.text;
        assert.equal(text({}), '00:01:35');
        assert.equal(text({ before: 'noch ' }), 'noch 00:01:35');
        assert.equal(text({ timerText: 'name' }), 'Pizza');
        assert.equal(text({ timerText: 'name' }, { ...t, label: undefined }), 'Küche');
        const end = new Date(t.end);
        assert.equal(
            text({ timerText: 'end' }),
            `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`,
        );
        assert.equal(page([{ id: 'c1', source: 'timer' }], t).next, NOW + 1000);
    });

    it('uses the seconds left for bars and limits', () => {
        const bar = page([{ id: 'c1', source: 'timer', kind: 'progress' }], timer('a', 150)).elements[0];
        assert.equal(bar.percent, 25);
        const content = {
            id: 'c1',
            source: 'timer',
            size: 'small',
            color: '#FFFFFF',
            thresholds: { below: { value: 60, color: '#FF0000' } },
        };
        assert.equal(page([content], timer('a', 61)).elements[0].color, '#FFFFFF');
        assert.equal(page([content], timer('a', 59)).elements[0].color, '#FF0000');
    });

    it('leaves out timers which are not running', () => {
        assert.deepEqual(page([{ id: 'c1', source: 'timer' }]).elements, []);
        assert.deepEqual(page([{ id: 'c1', source: 'timer', kind: 'icon', icon: '1' }]).elements, []);
        assert.deepEqual(page([{ id: 'c1', source: 'timer', kind: 'progress' }]).elements, []);
        const mixed = [
            { id: 'c1', source: 'timer', size: 'small' },
            { id: 'c2', source: 'text', text: 'Hallo', size: 'small' },
        ];
        assert.equal(page(mixed).elements[0].text, 'Hallo');
        assert.equal(page(mixed, timer('a', 10)).elements[0].text, '00:00:10');
    });

    it('fits large into the template of both displays', () => {
        for (const [size, width, height] of [
            ['52x16', 52, 10],
            ['32x8', 32, 6],
        ] as const) {
            for (const seconds of [5, 754, 36_005]) {
                const result = resolvePage(
                    normalizeAreas([
                        {
                            id: 'a1',
                            contents: [{ id: 'c1', source: 'timer' }],
                            places: { [size]: { box: [0, 0, width, height] } },
                        },
                    ]),
                    new Map<string, AreaState>(),
                    { size, regions: size === '52x16', ctx: context(timer('a', seconds)), now: NOW, lang: 'de' },
                );
                assert.deepEqual(result.warnings, []);
                const [w, h] = size.split('x').map(Number);
                const lit = pagePixels(result.elements, w, h, { icon: () => undefined, elapsed: () => 0 }).flatMap(
                    (p, i) => (p ? [i] : []),
                );
                const rows = lit.map(i => Math.floor(i / w));
                assert.equal(Math.max(...rows) - Math.min(...rows) + 1, size === '52x16' ? 10 : 5);
            }
        }
    });
});
