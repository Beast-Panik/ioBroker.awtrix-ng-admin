import assert from 'node:assert/strict';
import { clockReserveScript } from './clock-reserve';

describe('clock reserve script', () => {
    it('asks for the app and centers the time on the display', () => {
        const large = clockReserveScript('Eigene_Uhr', { width: 52, height: 16 });
        assert.ok(large.includes(String.raw`\"name\":\"Eigene_Uhr\"`));
        assert.ok(large.includes('text(17, 10, '));
        assert.ok(!large.includes('Authorization'));
        assert.ok(clockReserveScript('Uhr', { width: 32, height: 8 }).includes('text(7, 6, '));
    });

    it('sends the login of the device and refuses values that would break the source', () => {
        const source = clockReserveScript('Uhr', { width: 32, height: 8 }, 'Basic YTpi');
        assert.ok(source.includes(`'headers': {'Authorization': "Basic YTpi"}`));
        assert.throws(() => clockReserveScript('a"b', { width: 32, height: 8 }));
        assert.throws(() => clockReserveScript('Uhr', { width: 32, height: 8 }, 'Basic "x"'));
    });
});
