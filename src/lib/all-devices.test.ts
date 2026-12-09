/// <reference types="mocha" />
import { strict as assert } from 'node:assert';

import { allDeviceObjects, buildAllNotification, mirroredObjects } from './all-devices';
import { checkDeviceName } from './device-config';

describe('all-devices', () => {
    describe('mirroredObjects', () => {
        const objects = mirroredObjects();
        const ids = objects.map(o => o._id);

        it('mirrors the writable states of a device', () => {
            for (const id of [
                'display.power',
                'display.moodlight.color',
                'settings.brightness.brightness',
                'indicator.1.active',
                'notification.dismiss',
                'apps.next',
                'device.reboot',
            ]) {
                assert.ok(ids.includes(id), id);
            }
            assert.ok(objects.filter(o => o.type === 'state').every(o => o.common.write === true));
        });

        it('leaves out the firmware and read-only states', () => {
            assert.ok(!ids.some(id => id.startsWith('device.firmware')), 'firmware');
            assert.ok(!ids.some(id => id === 'info' || id.startsWith('info.')), 'info');
            assert.ok(!ids.includes('meta'), 'meta');
            assert.ok(!ids.includes('display.brightness'), 'read-only state');
        });

        it('keeps the channels and folders of the mirrored states', () => {
            for (const state of objects.filter(o => o.type === 'state')) {
                const parts = state._id.split('.');
                for (let i = 1; i < parts.length; i++) {
                    assert.ok(ids.includes(parts.slice(0, i).join('.')), `parent of ${state._id}`);
                }
            }
        });
    });

    describe('allDeviceObjects', () => {
        it('adds the notification for all devices without duplicates', () => {
            const ids = allDeviceObjects().map(o => o._id);
            for (const id of ['notification', 'notification.text', 'notification.json', 'notification.icon']) {
                assert.ok(ids.includes(id), id);
            }
            assert.equal(new Set(ids).size, ids.length);
        });
    });

    describe('buildAllNotification', () => {
        it('takes the set options', () => {
            assert.deepEqual(
                buildAllNotification('Hallo', {
                    icon: ' 37620 ',
                    textColor: '#FF0000',
                    durationMs: 5000.4,
                    hold: true,
                    wakeup: false,
                    sound: 'gong',
                }),
                { text: 'Hallo', icon: '37620', textColor: '#FF0000', durationMs: 5000, hold: true, sound: 'gong' },
            );
        });

        it('leaves out empty options', () => {
            assert.deepEqual(
                buildAllNotification('Hallo', { icon: '', textColor: null, durationMs: 0, hold: false, sound: ' ' }),
                { text: 'Hallo' },
            );
        });
    });

    it('reserves the name of the folder', () => {
        assert.notEqual(checkDeviceName('all'), null);
        assert.notEqual(checkDeviceName('ALL'), null);
    });
});
