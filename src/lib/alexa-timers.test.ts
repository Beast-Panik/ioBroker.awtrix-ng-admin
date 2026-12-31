import assert from 'node:assert/strict';
import { AlexaTimers } from './alexa-timers';

const ROOT = 'alexa2.0.Echo-Devices';
const list = (id: string): string => `${ROOT}.${id}.Timer.activeTimerList`;

function create(): AlexaTimers {
    const names: Record<string, string> = { A: 'Kitchen', B: 'Bath', C: 'Show', D: 'This Device', E: 'Everywhere' };
    const families: Record<string, string> = { A: 'ECHO', C: 'KNIGHT', D: 'VOX', E: 'WHA' };
    const timer = JSON.stringify([{ id: 't1', triggerTime: 1_800_000_000_000, durationMillis: 60_000 }]);
    return new AlexaTimers({
        language: 'en',
        subscribeForeignStatesAsync: () => Promise.resolve(),
        // X: list of a device that does not exist anymore
        getForeignStatesAsync: () =>
            Promise.resolve(
                Object.fromEntries(
                    ['A', 'B', 'C', 'D', 'E', 'X'].map(id => [list(id), { val: id === 'D' ? timer : '[]' }]),
                ),
            ),
        getForeignObjectAsync: (id: string) => {
            const name = names[id.split('.').pop()!];
            return Promise.resolve(name ? { common: { name } } : null);
        },
        getForeignStateAsync: (id: string) => {
            const val = families[id.split('.')[3]];
            return Promise.resolve(val ? { val } : null);
        },
    } as unknown as ioBroker.Adapter);
}

describe('alexa-timers', () => {
    it('offers devices, but no apps, groups and leftovers', async () => {
        const timers = create();
        await timers.start();
        assert.deepEqual(
            timers.devices().map(d => d.name),
            ['Bath', 'Kitchen', 'Show'],
        );
    });

    it('keeps the timers of all lists', async () => {
        const timers = create();
        await timers.start();
        assert.deepEqual(
            timers.list().map(t => t.device),
            [`${ROOT}.D`],
        );
        await timers.stateChanged(list('X'), { val: '[{"id":"t2","triggerTime":5}]' } as ioBroker.State);
        assert.deepEqual(
            timers
                .list()
                .map(t => t.id)
                .sort(),
            ['t1', 't2'],
        );
        await timers.stateChanged(list('D'), null);
        assert.deepEqual(
            timers.list().map(t => t.id),
            ['t2'],
        );
    });
});
