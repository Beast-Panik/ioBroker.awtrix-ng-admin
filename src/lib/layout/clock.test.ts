import assert from 'node:assert/strict';
import type { Area, AreaContent, AreaState, Page } from './areas';
import { normalizeAreas, resolvePage, ticks } from './areas';
import type { ClockKind, ClockOptions } from './clock';
import { clockCommands, clockText, normalizeClockOptions } from './clock';
import type { Box } from './model';
import { pagePixels } from './pixels';
import { renderRegions } from './render';
import type { ValueContext } from './resolve';

// Friday, 25.12.2026
const now = new Date(2026, 11, 25, 15, 7, 9);
const ctx: ValueContext = {
    state: () => undefined,
    input: () => undefined,
    history: () => undefined,
    formatNumber: value => String(value),
};

function areaWith(content: Partial<AreaContent>, box: Box, size = '52x16'): Area[] {
    return normalizeAreas([
        { id: 'a', contents: [{ id: 'c', color: '#FFFFFF', ...content }], places: { [size]: { box } } },
    ]);
}

function pageOf(areas: Area[], time: Date, size = '52x16'): Page {
    const states = new Map<string, AreaState>();
    return resolvePage(areas, states, { size, regions: size === '52x16', ctx, now: time.getTime(), lang: 'de' });
}

/** Lines of the display, # = pixel */
function draw(page: Page, width: number, height: number): string[] {
    const pixels = pagePixels(page.elements, width, height, { icon: () => undefined, elapsed: () => 0 });
    return Array.from({ length: height }, (_, y) =>
        pixels
            .slice(y * width, (y + 1) * width)
            .map(p => (p ? '#' : '.'))
            .join(''),
    );
}

describe('layout/clock', () => {
    it('formats the time', () => {
        const time = (o: ClockOptions, at = now): string => clockText('time', at, 'de', o);
        assert.equal(time({}), '15:07');
        assert.equal(time({ seconds: true }), '15:07:09');
        assert.equal(time({ hour12: true, ampm: true }), '03:07 PM');
        assert.equal(time({ hour12: true, leadingZero: false }), '3:07');
        assert.equal(time({ hour12: true, ampm: true }, new Date(2026, 0, 1, 0, 5)), '12:05 AM');
        assert.equal(time({ ampm: true }), '15:07');
    });

    it('formats the date', () => {
        const date = (o: ClockOptions, lang = 'de'): string => clockText('date', now, lang, o);
        assert.equal(date({}), '25.12.');
        assert.equal(date({}, 'en'), '12/25');
        assert.equal(date({ dateYear: 'two' }), '25.12.26');
        assert.equal(date({ dateOrder: 'ymd', dateSeparator: 'dash', dateYear: 'four' }), '2026-12-25');
        assert.equal(date({ dateSeparator: 'slash' }), '25/12');
        assert.equal(date({ monthNames: true, dateYear: 'four' }), '25. Dez 2026');
        assert.equal(date({ monthNames: true }, 'en'), 'Dec 25');
        assert.equal(date({ withWeekday: true }), 'Fr 25.12.');
        assert.equal(clockText('weekday', now, 'de', { shortName: true }), 'Fr');
    });

    it('drops unknown settings and settings of other sources', () => {
        assert.deepEqual(
            normalizeClockOptions({ seconds: 'yes', dateOrder: 'x', color2: 'red', leadingZero: true }),
            {},
        );
        const [area] = areaWith({ source: 'text', seconds: true, kind: 'sheet' }, [0, 0, 52, 16]);
        assert.equal(area.contents[0].seconds, undefined);
        assert.equal(area.contents[0].kind, 'text');
        assert.equal(areaWith({ source: 'time', kind: 'sheet' }, [0, 0, 52, 16])[0].contents[0].kind, 'text');
        assert.equal(areaWith({ source: 'date', kind: 'sheet' }, [0, 0, 52, 16])[0].contents[0].kind, 'sheet');
    });

    it('shows hours, minutes and seconds in double size across the large display', () => {
        const page = pageOf(areaWith({ source: 'time', seconds: true }, [0, 0, 52, 10]), now);
        const lines = draw(page, 52, 16);
        const used = lines.flatMap(line => [...line].flatMap((c, x) => (c === '#' ? [x] : [])));
        assert.ok(Math.min(...used) >= 1 && Math.max(...used) <= 50);
        assert.equal(lines.filter(line => line.includes('#')).length, 10);
        assert.deepEqual(page.warnings, []);
    });

    it('transfers every second only what changes every second', () => {
        const next = (c: Partial<AreaContent>): number =>
            pageOf(areaWith(c, [0, 0, 52, 10]), now).next! - now.getTime();
        assert.equal(next({ source: 'time', seconds: true }), 1000);
        assert.equal(next({ source: 'time', blink: true }), 1000);
        assert.equal(next({ source: 'time', kind: 'seconds' }), 1000);
        assert.equal(next({ source: 'time' }), 51_000);
        assert.equal(next({ source: 'time', kind: 'binary' }), 51_000);
        assert.equal(next({ source: 'date', kind: 'sheet' }), 51_000);
        assert.equal(ticks({ id: 'c', kind: 'text', source: 'date', seconds: true }), false);
    });

    it('blinks without moving the numbers', () => {
        const areas = areaWith({ source: 'time', blink: true }, [0, 0, 52, 5]);
        const odd = draw(pageOf(areas, now), 52, 5);
        const even = draw(pageOf(areas, new Date(now.getTime() + 1000)), 52, 5);
        const count = (lines: string[]): number => lines.join('').split('#').length - 1;
        assert.equal(count(even) - count(odd), 2);
        odd.forEach((line, y) => [...line].forEach((c, x) => assert.ok(c === '.' || even[y][x] === '#')));
    });

    it('fades the colons with a picture for each dot', () => {
        const at = (second: number, more: Partial<AreaContent> = {}, once = false): Page => {
            const areas = areaWith({ source: 'time', seconds: true, blink: true, fade: true, ...more }, [0, 0, 52, 10]);
            return resolvePage(areas, new Map(), {
                size: '52x16',
                regions: true,
                ctx,
                now: new Date(2026, 11, 25, 15, 7, second).getTime(),
                lang: 'de',
                once,
            });
        };
        const display = { width: 52, height: 16, layouts: true, fonts: [], uppercase: true };
        const regions = (page: Page, background?: string): Array<{ box: number[]; icon?: string }> => {
            const picked = { key: '52x16', variant: { elements: [], background }, dx: 0, dy: 0 };
            const { payload } = renderRegions(picked, page.elements, display);
            return (payload as unknown as { layout: { regions: Array<{ box: number[]; icon?: string }> } }).layout
                .regions;
        };
        const [digits, ...dots] = regions(at(8));
        assert.equal(digits.icon, undefined);
        assert.equal(dots.length, 4);
        assert.deepEqual(
            dots.map(d => d.box.slice(1)),
            [2, 6, 2, 6].map(y => [y, 2, 2]),
        );
        assert.ok(dots.every(d => d.icon!.startsWith('data:image/gif;base64,') && d.icon!.length < 2000));
        // brighter and darker in turn, sent once: a whole round
        const icons = [regions(at(8)), regions(at(9)), regions(at(8, {}, true))].map(r => r[1].icon);
        assert.equal(new Set(icons).size, 3);
        assert.equal(regions(at(10))[1].icon, icons[0]);
        assert.notEqual(regions(at(8), '#000040')[1].icon, icons[0]);
        assert.notEqual(regions(at(8, { color2: '#FF0000' }))[1].icon, icons[0]);

        // preview: dark at the start of even seconds, bright one second later; without regions: on and off
        const column = dots[0].box[0];
        const pixel = (page: Page, ms?: number): string | null =>
            pagePixels(page.elements, 52, 16, { icon: () => undefined, elapsed: () => 0, now: ms })[2 * 52 + column];
        assert.equal(pixel(at(8), 8000), '#000000');
        assert.equal(pixel(at(9), 9000), '#FFFFFF');
        assert.equal(pixel(at(8)), '#FFFFFF');
        assert.equal(pixel(at(9)), null);

        // the digits do not move, and fading needs blinking
        const still = at(8, { fade: undefined });
        assert.deepEqual(draw(still, 52, 16), draw(at(8), 52, 16));
        assert.equal(areaWith({ source: 'time', fade: true }, [0, 0, 52, 10])[0].contents[0].fade, undefined);
    });

    it('never scrolls a time with seconds, but cuts it off', () => {
        const page = pageOf(
            areaWith({ source: 'time', seconds: true, blink: true }, [0, 0, 20, 8], '32x8'),
            now,
            '32x8',
        );
        assert.equal(
            page.elements.some(r => r.element.type === 'text' && r.element.scroll === 'always'),
            false,
        );
        assert.equal(page.warnings.length, 1);
        assert.ok(draw(page, 32, 8).every(line => !line.slice(20).includes('#')));
    });

    it('shows medium texts on small clocks too', () => {
        const height = (size?: AreaContent['size']): number =>
            draw(pageOf(areaWith({ source: 'time', size }, [0, 0, 32, 8], '32x8'), now, '32x8'), 32, 8).filter(line =>
                line.includes('#'),
            ).length;
        assert.equal(height(), 5);
        assert.equal(height('medium'), 7);
    });

    it('draws wide digits if the text fits, else small ones', () => {
        const box: Box = [1, 11, 22, 5];
        const lines = (text: string, more: Partial<AreaContent> = {}): string[] =>
            draw(pageOf(areaWith({ source: 'text', text, size: 'bold', ...more }, box), now), 52, 16)
                .slice(11)
                .map(line => line.slice(1, 23));
        assert.deepEqual(lines('10.4°'), [
            '.###..#####...##.##.##',
            '..##..##.##...##.##.##',
            '..##..##.##...#####...',
            '..##..##.##......##...',
            '.####.#####.#....##...',
        ]);
        // 25 pixels: too wide
        const still = { scroll: 'never' } as const;
        assert.deepEqual(lines('-10.4°', still), lines('-10.4°', { ...still, size: 'small' }));
        const [area] = areaWith({ source: 'text', text: '9', size: 'bold' }, box);
        assert.equal(area.contents[0].size, 'bold');
    });

    it('shows small seconds at the bottom or top of the other digits', () => {
        const lines = (c: Partial<AreaContent>, box: Box = [0, 0, 52, 10], size = '52x16'): string[] => {
            const page = pageOf(areaWith({ source: 'time', seconds: true, ...c }, box, size), now, size);
            assert.deepEqual(page.warnings, []);
            const [width, height] = size.split('x').map(Number);
            return draw(page, width, height);
        };
        // columns of the seconds: the last 7 used ones
        const rows = (all: string[]): number[] => {
            const end = Math.max(...all.map(line => line.lastIndexOf('#'))) + 1;
            return all.flatMap((line, y) => (line.slice(end - 7, end).includes('#') ? [y] : []));
        };
        assert.deepEqual(rows(lines({ secondsSize: 'bottom' })), [5, 6, 7, 8, 9]);
        assert.deepEqual(rows(lines({ secondsSize: 'top' })), [0, 1, 2, 3, 4]);
        assert.equal(rows(lines({ secondsSize: 'same' })).length, 10);
        assert.equal(rows(lines({ secondsSize: 'bottom' }, [0, 0, 52, 8])).length, 5);
        // no room for larger digits: as usual
        const box: Box = [0, 0, 32, 8];
        assert.deepEqual(lines({ secondsSize: 'bottom' }, box, '32x8'), lines({}, box, '32x8'));
    });

    it('keeps the size of the digits with small seconds when the hour gets a second digit', () => {
        for (let width = 20; width <= 52; width++) {
            const used = [9, 10].map(hour => {
                const c: Partial<AreaContent> = {
                    source: 'time',
                    seconds: true,
                    secondsSize: 'bottom',
                    leadingZero: false,
                };
                const time = new Date(2026, 11, 25, hour, 48, 20);
                const lines = draw(pageOf(areaWith(c, [0, 0, width, 10]), time), 52, 16);
                return lines.filter(line => line.includes('#')).length;
            });
            if (width >= 34) {
                assert.equal(used[0], used[1], `width ${width}`);
            }
        }
    });

    it('shows the texts before and after a value in their own color and size', () => {
        const temperature: ValueContext = { ...ctx, state: () => ({ val: 21.5 }) };
        const page = (c: Partial<AreaContent>, box: Box, size = '52x16'): Page =>
            resolvePage(
                areaWith({ source: 'state', oid: 'x', before: 'Temp ', beforeColor: '#808080', ...c }, box, size),
                new Map(),
                { size, regions: size === '52x16', ctx: temperature, now: now.getTime(), lang: 'de' },
            );
        const colors = (p: Page, width: number, height: number): Array<string | null> =>
            pagePixels(p.elements, width, height, { icon: () => undefined, elapsed: () => 0 });
        const rows = (p: Page, color: string): number[] => {
            const all = colors(p, 52, 16);
            return Array.from({ length: 16 }, (_, y) => y).filter(y => all.slice(y * 52, y * 52 + 52).includes(color));
        };

        // small, at the bottom of a value in double size
        const small = page({ beforeSize: 'bottom' }, [0, 0, 52, 10]);
        assert.equal(rows(small, '#FFFFFF').length, 10);
        assert.equal(Math.min(...rows(small, '#808080')), 5);
        assert.ok(Math.max(...rows(page({ beforeSize: 'top' }, [0, 0, 52, 10]), '#808080')) <= 5);

        // the same size, a color of its own only
        const same = page({}, [0, 0, 52, 6]);
        assert.deepEqual(new Set(colors(same, 52, 16)), new Set([null, '#808080', '#FFFFFF']));

        // the color of the value depends on the value, that of the text does not
        const warm = page({ thresholds: { above: { value: 20, color: '#FF0000' } } }, [0, 0, 52, 6]);
        assert.deepEqual(new Set(colors(warm, 52, 16)), new Set([null, '#808080', '#FF0000']));

        // a scrolling text keeps the colors
        const long = page({ before: 'Temperatur im Wohnzimmer: ' }, [0, 0, 52, 6]);
        assert.deepEqual(long.elements[0].pieces, [
            { text: 'Temperatur im Wohnzimmer: ', color: '#808080' },
            { text: '21.5', color: '#FFFFFF' },
        ]);

        // small clocks: scrolling across the display and cut off in a small area
        const full = page({ before: 'Temperatur: ' }, [0, 0, 32, 8], '32x8');
        assert.equal(full.elements[0].pieces?.length, 2);
        const cut = page({}, [12, 0, 18, 8], '32x8');
        assert.equal(cut.warnings.length, 1);
        assert.ok(new Set(colors(cut, 32, 8)).has('#808080'));
    });

    it('drops invalid colors and sizes of the texts before and after', () => {
        const [area] = areaWith(
            { beforeColor: 'red', afterSize: 'huge' as never, afterColor: '#ff00aa' },
            [0, 0, 52, 8],
        );
        const { beforeColor, afterSize, afterColor } = area.contents[0];
        assert.deepEqual([beforeColor, afterSize, afterColor], [undefined, undefined, '#FF00AA']);
    });

    it('draws all kinds inside their area', () => {
        const kinds: ClockKind[] = ['sheet', 'month', 'week', 'binary', 'seconds'];
        const clock = { now, lang: 'de' };
        for (const kind of kinds) {
            for (let w = 1; w <= 52; w++) {
                for (let h = 1; h <= 16; h++) {
                    for (const align of ['start', 'center', 'end'] as const) {
                        const commands = clockCommands(kind, [5, 0, w, h], align, clock, { seconds: true });
                        for (const command of commands ?? []) {
                            const [, x, y, cw, ch] = command as unknown as [string, number, number, number, number];
                            const inside = x >= 0 && y >= 0 && cw > 0 && ch > 0 && x + cw <= w && y + ch <= h;
                            assert.ok(inside, `${kind} ${w}x${h}: ${JSON.stringify(command)}`);
                        }
                    }
                }
            }
            assert.equal(clockCommands(kind, [0, 0, 1, 1], 'start', clock, {}), undefined);
        }
    });

    it('marks today in the week and in the month', () => {
        const at = (o: ClockOptions): number =>
            clockCommands('week', [0, 0, 7, 1], 'start', { now, lang: 'de' }, { color: '#111111', ...o })!.findIndex(
                c => c[5] === '#111111',
            );
        assert.equal(at({}), 4);
        assert.equal(at({ weekStart: 'sunday' }), 5);
        const days = clockCommands('month', [0, 0, 20, 11], 'start', { now, lang: 'de' }, { color3: '#222222' })!;
        assert.equal(days.length, 31);
        assert.equal(
            days.findIndex(c => c[5] === '#222222'),
            24,
        );
    });
});
