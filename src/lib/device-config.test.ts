/// <reference types="mocha" />
import { strict as assert } from 'node:assert';

import type { DiscoveredDevice } from './discovery';
import {
    appMatchesDevice,
    boardName,
    checkDeviceName,
    describeDiscoveredDevice,
    labelDiscoveredDevice,
    mergeDiscoveredDevices,
    resolveDeviceAuth,
    resolveTargetDevices,
    suggestDeviceName,
    validateDevices,
} from './device-config';

function found(partial: Partial<DiscoveredDevice>): DiscoveredDevice {
    return {
        id: '',
        name: '',
        host: '',
        port: 80,
        reachable: true,
        authRequired: false,
        sources: ['mdns'],
        ...partial,
    };
}

describe('device-config', () => {
    describe('checkDeviceName', () => {
        it('accepts letters, digits, _ and -', () => {
            assert.equal(checkDeviceName('kueche'), null);
            assert.equal(checkDeviceName('Flur_2-oben'), null);
            assert.equal(checkDeviceName('a'.repeat(32)), null);
        });

        it('rejects missing, invalid and too long names', () => {
            assert.notEqual(checkDeviceName(''), null);
            assert.notEqual(checkDeviceName(undefined), null);
            assert.notEqual(checkDeviceName('küche'), null);
            assert.notEqual(checkDeviceName('wohn zimmer'), null);
            assert.notEqual(checkDeviceName('a.b'), null);
            assert.notEqual(checkDeviceName('a'.repeat(33)), null);
        });

        it('rejects reserved names (case is ignored)', () => {
            assert.notEqual(checkDeviceName('info'), null);
            assert.notEqual(checkDeviceName('Apps'), null);
        });
    });

    describe('validateDevices', () => {
        it('normalizes rows and fills in defaults', () => {
            const { devices, errors } = validateDevices([
                { name: ' kueche ', host: ' 172.22.0.138 ', port: '8080', deviceId: 'cc:c4:b2:77:b9:61' },
                { enabled: false, name: 'flur', host: 'flur.local', userName: ' admin ', userPassword: ' x\u0007y ' },
            ]);

            assert.deepEqual(errors, []);
            assert.deepEqual(devices, [
                {
                    enabled: true,
                    name: 'kueche',
                    host: '172.22.0.138',
                    port: 8080,
                    deviceId: 'cc:c4:b2:77:b9:61',
                    userName: '',
                    userPassword: '',
                },
                {
                    enabled: false,
                    name: 'flur',
                    host: 'flur.local',
                    port: 80,
                    deviceId: '',
                    userName: 'admin',
                    // encrypted value - not trimmed
                    userPassword: ' x\u0007y ',
                },
            ]);
        });

        it('skips invalid and duplicate names (case is ignored)', () => {
            const { devices, errors } = validateDevices([
                { name: 'kueche', host: 'a' },
                { name: 'Kueche', host: 'b' },
                { name: 'info', host: 'c' },
                { name: '', host: 'd' },
                null,
                'text',
            ]);

            assert.deepEqual(
                devices.map(d => d.host),
                ['a'],
            );
            assert.equal(errors.length, 3);
        });

        it('accepts a missing table', () => {
            assert.deepEqual(validateDevices(undefined), { devices: [], errors: [] });
        });
    });

    describe('suggestDeviceName', () => {
        it('uses the cleaned up hostname', () => {
            assert.equal(suggestDeviceName({ name: 'awtrixng-77b961', id: 'ccc4b277b961' }, []), 'awtrixng-77b961');
            assert.equal(suggestDeviceName({ name: 'Wohn Zimmer.local', id: '' }, []), 'wohn_zimmer_local');
        });

        it('makes the name unique', () => {
            assert.equal(suggestDeviceName({ name: 'clock', id: '' }, ['Clock', 'clock_2']), 'clock_3');
        });

        it('avoids empty and reserved names', () => {
            assert.equal(suggestDeviceName({ name: '***', id: 'ccc4b277b961' }, []), 'clock_77b961');
            assert.equal(suggestDeviceName({ name: '', id: '' }, []), 'clock');
            assert.equal(suggestDeviceName({ name: 'info', id: '' }, []), 'clock_info');
        });

        it('keeps the length limit with a suffix', () => {
            const name = suggestDeviceName({ name: 'x'.repeat(40), id: '' }, ['x'.repeat(32)]);
            assert.equal(name, `${'x'.repeat(30)}_2`);
        });
    });

    describe('mergeDiscoveredDevices', () => {
        it('adds new devices and keeps the existing rows', () => {
            const result = mergeDiscoveredDevices(
                [{ enabled: false, name: 'kueche', host: '172.22.0.10', port: 80, deviceId: 'aabbccddeeff' }],
                [
                    found({ id: 'aabbccddeeff', name: 'awtrixng-ddeeff', host: '172.22.0.10' }),
                    found({ id: 'ccc4b277b961', name: 'awtrixng-77b961', host: '172.22.0.138' }),
                ],
            );

            assert.deepEqual(result.added, ['awtrixng-77b961']);
            assert.deepEqual(result.updated, []);
            assert.deepEqual(
                result.matches.map(m => [m.name, m.status]),
                [
                    ['kueche', 'known'],
                    ['awtrixng-77b961', 'added'],
                ],
            );
            assert.deepEqual(result.devices, [
                {
                    enabled: false,
                    name: 'kueche',
                    host: '172.22.0.10',
                    port: 80,
                    deviceId: 'aabbccddeeff',
                    userName: '',
                    userPassword: '',
                },
                {
                    enabled: true,
                    name: 'awtrixng-77b961',
                    host: '172.22.0.138',
                    port: 80,
                    deviceId: 'ccc4b277b961',
                    userName: '',
                    userPassword: '',
                    model: '',
                    firmware: '',
                },
            ]);
        });

        it('fills in model and firmware of all found devices', () => {
            const result = mergeDiscoveredDevices(
                [
                    { name: 'kueche', host: '172.22.0.10', port: 80, deviceId: 'aabbccddeeff', model: 'alt' },
                    { name: 'flur', host: '172.22.0.20', port: 80, deviceId: '', model: 'ESP32', firmware: '1.1.2' },
                ],
                [
                    found({ id: 'aabbccddeeff', host: '172.22.0.10', boardType: 'tc002', version: '1.3.0' }),
                    // login required: no details - the old values are kept
                    found({ id: '', host: '172.22.0.20', authRequired: true }),
                    found({
                        id: 'ccc4b277b961',
                        name: 'neu',
                        host: '172.22.0.138',
                        boardType: 'awtrixng',
                        version: '1.3.0',
                    }),
                ],
            );

            assert.deepEqual(
                result.devices.map(d => [d.name, d.model, d.firmware]),
                [
                    ['kueche', 'TC002', '1.3.0'],
                    ['flur', 'ESP32', '1.1.2'],
                    ['neu', 'ESP32', '1.3.0'],
                ],
            );
            assert.deepEqual(result.added, ['neu']);
            assert.deepEqual(result.updated, []);
        });

        it('keeps the credentials of the rows (password stays encrypted)', () => {
            const result = mergeDiscoveredDevices(
                [
                    {
                        name: 'kueche',
                        host: '172.22.0.10',
                        port: 80,
                        deviceId: '',
                        userName: 'admin',
                        userPassword: '\u0001x',
                    },
                ],
                [found({ id: 'aabbccddeeff', name: 'awtrixng-ddeeff', host: '172.22.0.10' })],
            );

            assert.deepEqual(result.updated, ['kueche']);
            assert.equal(result.devices[0].userName, 'admin');
            assert.equal(result.devices[0].userPassword, '\u0001x');
        });

        it('updates the address of a device found by its uid (any notation of the MAC)', () => {
            const result = mergeDiscoveredDevices(
                [{ name: 'kueche', host: '172.22.0.10', port: 80, deviceId: 'AA:BB:CC:DD:EE:FF' }],
                [found({ id: 'aabbccddeeff', name: 'awtrixng-ddeeff', host: '172.22.0.99', port: 8080 })],
            );

            assert.deepEqual(result.added, []);
            assert.deepEqual(result.updated, ['kueche']);
            assert.equal(result.devices[0].host, '172.22.0.99');
            assert.equal(result.devices[0].port, 8080);
            assert.equal(result.devices[0].deviceId, 'AA:BB:CC:DD:EE:FF');
        });

        it('fills in the uid of a device found by its address', () => {
            const result = mergeDiscoveredDevices(
                [{ name: 'flur', host: '172.22.0.20', port: 80, deviceId: '' }],
                [found({ id: '112233445566', name: 'awtrixng-445566', host: '172.22.0.20' })],
            );

            assert.deepEqual(result.added, []);
            assert.deepEqual(result.updated, ['flur']);
            assert.equal(result.devices[0].deviceId, '112233445566');
        });

        it('reports nothing if all devices are known', () => {
            const result = mergeDiscoveredDevices(
                [{ name: 'flur', host: '172.22.0.20', port: 80, deviceId: '112233445566' }],
                [found({ id: '112233445566', name: 'awtrixng-445566', host: '172.22.0.20' })],
            );

            assert.deepEqual(result.added, []);
            assert.deepEqual(result.updated, []);
        });

        it('gives every new device a unique name', () => {
            const result = mergeDiscoveredDevices(
                [],
                [
                    found({ id: '000000000001', name: 'clock', host: '192.168.77.1' }),
                    found({ id: '000000000002', name: 'clock', host: '192.168.77.2' }),
                ],
            );

            assert.deepEqual(result.added, ['clock', 'clock_2']);
        });
    });

    describe('resolveDeviceAuth', () => {
        it('prefers the own credentials of the device', () => {
            assert.deepEqual(
                resolveDeviceAuth(
                    { userName: 'uhr', userPassword: 'geheim' },
                    { userName: 'alle', userPassword: 'pw' },
                ),
                { username: 'uhr', password: 'geheim' },
            );
        });

        it('uses the credentials of the instance configuration otherwise', () => {
            assert.deepEqual(
                resolveDeviceAuth({ userName: '', userPassword: 'ignored' }, { userName: 'alle', userPassword: 'pw' }),
                { username: 'alle', password: 'pw' },
            );
            assert.equal(
                resolveDeviceAuth({ userName: '', userPassword: '' }, { userName: '', userPassword: 'pw' }),
                undefined,
            );
        });
    });

    describe('boardName', () => {
        it('names the model of the board type', () => {
            assert.equal(boardName('tc002'), 'TC002');
            assert.equal(boardName('AWTRIXNG'), 'ESP32');
            assert.equal(boardName('linux'), 'Linux');
            assert.equal(boardName('tc003'), 'tc003');
            assert.equal(boardName(undefined), '');
        });
    });

    describe('describeDiscoveredDevice', () => {
        it('names model and firmware', () => {
            assert.equal(
                describeDiscoveredDevice({ boardType: 'tc002', version: '1.3.0', authRequired: false }),
                'TC002, 1.3.0',
            );
            assert.equal(
                describeDiscoveredDevice({ boardType: 'awtrixng', version: '1.1.2', authRequired: false }),
                'ESP32, 1.1.2',
            );
            assert.equal(
                describeDiscoveredDevice({ boardType: 'tc003', version: undefined, authRequired: false }),
                'tc003',
            );
        });

        it('reports a login instead of unknown details', () => {
            assert.equal(describeDiscoveredDevice({ authRequired: true }), 'login required');
            assert.equal(describeDiscoveredDevice({ authRequired: false }), '');
        });

        it('adds the details to the name', () => {
            assert.equal(
                labelDiscoveredDevice('kueche', { boardType: 'tc002', version: '1.3.0', authRequired: false }),
                'kueche (TC002, 1.3.0)',
            );
            assert.equal(labelDiscoveredDevice('flur', { authRequired: false }), 'flur');
        });
    });

    describe('resolveTargetDevices', () => {
        const devices = [
            { name: 'kueche', enabled: true },
            { name: 'flur', enabled: true },
            { name: 'keller', enabled: false },
        ];

        it('uses all enabled devices without selection', () => {
            for (const selector of [undefined, null, '', [], ' , ']) {
                assert.deepEqual(resolveTargetDevices(selector, devices), {
                    targets: ['kueche', 'flur'],
                    error: null,
                });
            }
        });

        it('accepts a name, comma separated names and a list', () => {
            assert.deepEqual(resolveTargetDevices('flur', devices).targets, ['flur']);
            assert.deepEqual(resolveTargetDevices('flur, kueche', devices).targets, ['flur', 'kueche']);
            assert.deepEqual(resolveTargetDevices(['kueche', 'kueche'], devices).targets, ['kueche']);
        });

        it('rejects unknown and disabled devices', () => {
            const unknown = resolveTargetDevices(['kueche', 'bad'], devices);
            assert.deepEqual(unknown.targets, []);
            assert.match(unknown.error ?? '', /Unknown device: bad/);

            const disabled = resolveTargetDevices('keller', devices);
            assert.deepEqual(disabled.targets, []);
            assert.match(disabled.error ?? '', /disabled: keller/);
        });

        it('rejects other types and a missing configuration', () => {
            assert.notEqual(resolveTargetDevices(42, devices).error, null);
            assert.notEqual(resolveTargetDevices(undefined, []).error, null);
        });
    });

    describe('appMatchesDevice', () => {
        it('shows apps without selection on all devices', () => {
            assert.equal(appMatchesDevice({}, 'kueche'), true);
            assert.equal(appMatchesDevice({ devices: [] }, 'kueche'), true);
        });

        it('shows apps just on the selected devices', () => {
            assert.equal(appMatchesDevice({ devices: ['flur'] }, 'kueche'), false);
            assert.equal(appMatchesDevice({ devices: ['flur', 'kueche'] }, 'kueche'), true);
            assert.equal(appMatchesDevice({ devices: 'flur, kueche' }, 'kueche'), true);
            assert.equal(appMatchesDevice({ devices: 'flur' }, 'kueche'), false);
        });
    });
});
