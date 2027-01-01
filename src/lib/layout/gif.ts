/** Writes small animated GIFs (the clocks play them on their own, smoother than any transfer could be) */

/** LZW as used by GIF, in sub-blocks */
function compress(indexes: readonly number[], codeSize: number): number[] {
    const clear = 1 << codeSize;
    const bytes: number[] = [];
    let buffer = 0;
    let bits = 0;
    let size = codeSize + 1;
    let next = clear + 2;
    let table = new Map<number, number>();
    const write = (code: number): void => {
        buffer |= code << bits;
        bits += size;
        while (bits >= 8) {
            bytes.push(buffer & 255);
            buffer >>= 8;
            bits -= 8;
        }
    };

    write(clear);
    let prefix = indexes[0];
    for (const index of indexes.slice(1)) {
        const key = (prefix << 8) | index;
        const known = table.get(key);
        if (known !== undefined) {
            prefix = known;
            continue;
        }
        write(prefix);
        if (next === 4096) {
            write(clear);
            table = new Map();
            size = codeSize + 1;
            next = clear + 2;
        } else {
            if (next === 1 << size) {
                size++;
            }
            table.set(key, next++);
        }
        prefix = index;
    }
    write(prefix);
    write(clear + 1);
    if (bits) {
        bytes.push(buffer & 255);
    }

    const blocks: number[] = [];
    for (let i = 0; i < bytes.length; i += 255) {
        const block = bytes.slice(i, i + 255);
        blocks.push(block.length, ...block);
    }
    return [codeSize, ...blocks, 0];
}

/** Picture of an animation */
export interface GifFrame {
    /** color of each pixel, row by row */
    indexes: readonly number[];
    /** hundredths of a second */
    delay: number;
}

/**
 * Animated GIF
 *
 * @param width - width in pixels
 * @param height - height in pixels
 * @param colors - at most 256 colors [red, green, blue]
 * @param frames - pictures
 * @param endless - starts again after the last picture
 */
export function encodeGif(
    width: number,
    height: number,
    colors: ReadonlyArray<readonly number[]>,
    frames: readonly GifFrame[],
    endless: boolean,
): Uint8Array {
    const word = (n: number): number[] => [n & 255, n >> 8];
    const ascii = (text: string): number[] => [...text].map(c => c.charCodeAt(0));
    const depth = Math.max(Math.ceil(Math.log2(colors.length)), 2);
    const table = Array.from({ length: 1 << depth }, (_, i) => colors[i] ?? [0, 0, 0]);
    const bytes = [
        ...ascii('GIF89a'),
        ...word(width),
        ...word(height),
        0xf0 | (depth - 1),
        0,
        0,
        ...table.flat(),
        ...(endless ? [0x21, 0xff, 11, ...ascii('NETSCAPE2.0'), 3, 1, 0, 0, 0] : []),
    ];
    for (const { indexes, delay } of frames) {
        bytes.push(0x21, 0xf9, 4, 4, ...word(delay), 0, 0);
        bytes.push(0x2c, 0, 0, 0, 0, ...word(width), ...word(height), 0, ...compress(indexes, depth));
    }
    bytes.push(0x3b);
    return Uint8Array.from(bytes);
}
