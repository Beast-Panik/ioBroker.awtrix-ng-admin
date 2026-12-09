/// <reference types="mocha" />

import { strict as assert } from 'node:assert';
import { directedBroadcast, normalizeDeviceId } from './discovery';

describe('discovery', () => {
    describe('normalizeDeviceId', () => {
        it('keeps a uid as the device reports it', () => {
            assert.equal(normalizeDeviceId('aabbcc112233'), 'aabbcc112233');
        });

        it('accepts a MAC address with colons or dashes in any case', () => {
            assert.equal(normalizeDeviceId('AA:BB:CC:11:22:33'), 'aabbcc112233');
            assert.equal(normalizeDeviceId('aa-bb-cc-11-22-33'), 'aabbcc112233');
        });

        it('returns an empty string for anything else', () => {
            assert.equal(normalizeDeviceId(undefined), '');
            assert.equal(normalizeDeviceId(null), '');
            assert.equal(normalizeDeviceId(42), '');
            assert.equal(normalizeDeviceId(''), '');
        });
    });

    describe('directedBroadcast', () => {
        it('calculates the broadcast address of a /24 network', () => {
            assert.equal(directedBroadcast('192.168.1.42', '255.255.255.0'), '192.168.1.255');
        });

        it('calculates the broadcast address of other networks', () => {
            assert.equal(directedBroadcast('192.168.1.138', '255.255.252.0'), '192.168.3.255');
            assert.equal(directedBroadcast('192.168.77.6', '255.0.0.0'), '10.255.255.255');
        });

        it('returns the address itself for a /32 network', () => {
            assert.equal(directedBroadcast('10.8.0.2', '255.255.255.255'), '10.8.0.2');
        });
    });
});
