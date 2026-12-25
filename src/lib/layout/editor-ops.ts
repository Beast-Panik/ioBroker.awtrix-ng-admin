/**
 * Operations of the app editor on the box of an area - pure functions, tested in Node. All boxes snap to whole pixels
 * and stay inside the display.
 */
import type { Box } from './model';

/** Corner or edge of the selection that is dragged */
export type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/**
 * Moves a box by whole pixels, the size stays and the box stays inside the display
 *
 * @param box - box of the element
 * @param dx - pixels to the right
 * @param dy - pixels down
 * @param width - width of the display
 * @param height - height of the display
 */
export function moveBox(box: Box, dx: number, dy: number, width: number, height: number): Box {
    const [x, y, w, h] = box;
    const nx = Math.min(Math.max(x + Math.round(dx), 0), Math.max(width - w, 0));
    const ny = Math.min(Math.max(y + Math.round(dy), 0), Math.max(height - h, 0));
    return [nx, ny, w, h];
}

/**
 * Changes the size of a box by dragging a corner or an edge (at least 1 x 1 pixel, inside the display)
 *
 * @param box - box of the element
 * @param handle - dragged corner or edge
 * @param dx - pixels to the right
 * @param dy - pixels down
 * @param width - width of the display
 * @param height - height of the display
 */
export function resizeBox(box: Box, handle: Handle, dx: number, dy: number, width: number, height: number): Box {
    let [left, top] = box;
    let right = box[0] + box[2];
    let bottom = box[1] + box[3];
    const mx = Math.round(dx);
    const my = Math.round(dy);

    if (handle.includes('w')) {
        left = Math.min(Math.max(left + mx, 0), right - 1);
    }
    if (handle.includes('e')) {
        right = Math.max(Math.min(right + mx, width), left + 1);
    }
    if (handle.includes('n')) {
        top = Math.min(Math.max(top + my, 0), bottom - 1);
    }
    if (handle.includes('s')) {
        bottom = Math.max(Math.min(bottom + my, height), top + 1);
    }
    return [left, top, right - left, bottom - top];
}
