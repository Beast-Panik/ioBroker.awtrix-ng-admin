/**
 * Advance widths and rows of the fonts of devices without region layouts (measured on an ESP32 clock with firmware
 * 1.3.0: draw text "I<c>I" against "II", rows with draw text at y = 1). Used to align still texts in their box - the
 * device has no alignment for draw commands. The widths include the column between two characters, so a text is one pixel narrower than the sum.
 */
export interface FontMetrics {
    /** advance of characters not listed in widths */
    defaultWidth: number;
    /** advance widths of the characters which differ from defaultWidth */
    widths: Record<string, number>;
    /** rows of capital letters and digits */
    capHeight: number;
    /** rows including descenders */
    height: number;
    /** rows the glyphs reach above the y of a draw command (top of the capital letters = y - above) */
    above: number;
}

export const FONT_METRICS: Record<string, FontMetrics> = {
    small: {
        defaultWidth: 4,
        widths: {
            ' ': 2,
            '!': 2,
            "'": 2,
            '(': 3,
            ')': 3,
            ',': 3,
            '.': 2,
            ':': 2,
            ';': 3,
            I: 2,
            M: 6,
            N: 5,
            Q: 5,
            W: 6,
            '`': 3,
            i: 2,
            '|': 2,
            '°': 3,
        },
        capHeight: 5,
        height: 6,
        above: 0,
    },
    large: {
        defaultWidth: 4,
        widths: {
            ' ': 2,
            '!': 2,
            '#': 6,
            '&': 5,
            "'": 2,
            '(': 3,
            ')': 3,
            '*': 5,
            ',': 2,
            '.': 2,
            ':': 2,
            ';': 2,
            '@': 5,
            G: 5,
            H: 5,
            M: 6,
            N: 5,
            O: 5,
            Q: 5,
            W: 6,
            '`': 3,
            m: 6,
            w: 6,
            '|': 2,
            ß: 6,
            '€': 5,
        },
        capHeight: 7,
        height: 8,
        above: 1,
    },
    'matrix-light6': {
        defaultWidth: 4,
        widths: {
            1: 3,
            ' ': 2,
            '!': 2,
            '#': 6,
            '&': 5,
            "'": 2,
            '(': 3,
            ')': 3,
            ',': 2,
            '.': 2,
            ':': 2,
            ';': 2,
            '@': 5,
            G: 5,
            H: 5,
            I: 2,
            M: 6,
            N: 5,
            O: 5,
            Q: 5,
            W: 6,
            '`': 3,
            i: 2,
            l: 2,
            m: 6,
            w: 6,
            '|': 2,
            '~': 5,
            ß: 5,
        },
        capHeight: 5,
        height: 6,
        above: 0,
    },
    'matrix-chunky8x6': {
        defaultWidth: 6,
        widths: {},
        capHeight: 7,
        height: 8,
        above: 1,
    },
};

// drawn by the adapter only, see BOLD in glyphs.ts
FONT_METRICS.bold = {
    ...FONT_METRICS.small,
    widths: {
        ...FONT_METRICS.small.widths,
        ...Object.fromEntries([...'0123456789'].map(digit => [digit, 6])),
        '-': 3,
    },
};

/**
 * Metrics of a font - unknown fonts use the metrics of a similar one (fonts with 8 rows like matrix-chunky8x6, else
 * small)
 *
 * @param font - name of the font
 */
export function fontMetrics(font: string | undefined): FontMetrics {
    if (font && FONT_METRICS[font]) {
        return FONT_METRICS[font];
    }
    if (font && /8/.test(font)) {
        return FONT_METRICS['matrix-chunky8x6'];
    }
    if (font && /6/.test(font)) {
        return FONT_METRICS['matrix-light6'];
    }
    return FONT_METRICS.small;
}

/**
 * Width of a text in pixels
 *
 * @param text - text as drawn (case already applied)
 * @param font - name of the font
 */
export function textWidth(text: string, font: string | undefined): number {
    const metrics = fontMetrics(font);
    let width = 0;
    for (const char of text) {
        width += metrics.widths[char] ?? metrics.defaultWidth;
    }
    return Math.max(width - 1, 0);
}
