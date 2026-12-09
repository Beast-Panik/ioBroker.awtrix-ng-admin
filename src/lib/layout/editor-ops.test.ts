/// <reference types="mocha" />
import { strict as assert } from 'node:assert';

import {
    addElement,
    editorSizes,
    elementIds,
    moveBox,
    newElement,
    nextElementId,
    removeElement,
    reorderElement,
    resizeBox,
    updateElement,
    withVariant,
} from './editor-ops';
import type { LayoutVariant } from './model';
import { normalizeLayout } from './model';

describe('layout editor operations', () => {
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

    it('nextElementId and newElement', () => {
        assert.equal(nextElementId('text', ['text1', 'text2', 'icon1']), 'text3');
        assert.equal(nextElementId('icon', []), 'icon1');
        assert.deepEqual(newElement('progress', 'p', 32, 8).box, [0, 7, 32, 1]);
        assert.deepEqual(newElement('chart', 'c', 52, 16).box, [0, 8, 52, 8]);
        assert.deepEqual(newElement('text', 't', 32, 8).box, [9, 0, 23, 8]);
        // every new element survives the normalization
        for (const type of ['text', 'icon', 'progress', 'chart', 'rect', 'line'] as const) {
            const layout = normalizeLayout({ variants: { '32x8': { elements: [newElement(type, 'e', 32, 8)] } } });
            assert.equal(layout.variants['32x8'].elements.length, 1, type);
        }
    });

    it('add, update, remove and reorder elements', () => {
        let variant: LayoutVariant = { elements: [] };
        variant = addElement(variant, newElement('rect', 'a', 32, 8))!;
        variant = addElement(variant, newElement('line', 'b', 32, 8))!;
        variant = updateElement(variant, 'a', { color: '#FF0000', fill: undefined });
        assert.equal(variant.elements[0].color, '#FF0000');
        assert.ok(!('fill' in variant.elements[0]));
        variant = reorderElement(variant, 'a', 1);
        assert.deepEqual(
            variant.elements.map(e => e.id),
            ['b', 'a'],
        );
        assert.equal(reorderElement(variant, 'a', 1), variant);
        variant = removeElement(variant, 'b');
        assert.deepEqual(
            variant.elements.map(e => e.id),
            ['a'],
        );
        let full: LayoutVariant = { elements: [] };
        for (let i = 0; i < 16; i++) {
            full = addElement(full, newElement('rect', `r${i}`, 32, 8))!;
        }
        assert.equal(addElement(full, newElement('rect', 'x', 32, 8)), undefined);
    });

    it('withVariant, elementIds and editorSizes', () => {
        let layout = withVariant(null, '32x8', { elements: [newElement('icon', 'i', 32, 8)] });
        layout = withVariant(layout, '52x16', { elements: [newElement('text', 't', 52, 16)] });
        assert.deepEqual(elementIds(layout), ['i', 't']);
        assert.equal(withVariant(withVariant(layout, '32x8', undefined), '52x16', undefined), null);
        assert.deepEqual(editorSizes(['52x16', '32x8'], { version: 1, variants: { '64x8': { elements: [] } } }), [
            '32x8',
            '64x8',
            '52x16',
        ]);
    });
});
