import assert from 'node:assert/strict';
import { moveBox, resizeBox } from './editor-ops';

describe('app editor operations', () => {
    it('moveBox snaps to pixels and stays inside the display', () => {
        assert.deepEqual(moveBox([2, 2, 8, 4], 1.4, -0.6, 32, 8), [3, 1, 8, 4]);
        assert.deepEqual(moveBox([2, 2, 8, 4], 100, 100, 32, 8), [24, 4, 8, 4]);
        assert.deepEqual(moveBox([2, 2, 8, 4], -100, -100, 32, 8), [0, 0, 8, 4]);
    });

    it('resizeBox at corners and edges keeps at least one pixel', () => {
        assert.deepEqual(resizeBox([4, 2, 8, 4], 'se', 3, 1, 32, 8), [4, 2, 11, 5]);
        assert.deepEqual(resizeBox([4, 2, 8, 4], 'nw', -2, -1, 32, 8), [2, 1, 10, 5]);
        assert.deepEqual(resizeBox([4, 2, 8, 4], 'e', -20, 0, 32, 8), [4, 2, 1, 4]);
        assert.deepEqual(resizeBox([4, 2, 8, 4], 'n', 0, 10, 32, 8), [4, 5, 8, 1]);
        assert.deepEqual(resizeBox([4, 2, 8, 4], 'se', 100, 100, 32, 8), [4, 2, 28, 6]);
        assert.deepEqual(resizeBox([4, 2, 8, 4], 'w', -100, 0, 32, 8), [0, 2, 12, 4]);
    });
});
