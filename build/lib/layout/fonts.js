"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var fonts_exports = {};
__export(fonts_exports, {
  FONT_METRICS: () => FONT_METRICS,
  fontMetrics: () => fontMetrics,
  textWidth: () => textWidth
});
module.exports = __toCommonJS(fonts_exports);
const FONT_METRICS = {
  small: {
    defaultWidth: 4,
    widths: {
      " ": 2,
      "!": 2,
      "'": 2,
      "(": 3,
      ")": 3,
      ",": 3,
      ".": 2,
      ":": 2,
      ";": 3,
      I: 2,
      M: 6,
      N: 5,
      Q: 5,
      W: 6,
      "`": 3,
      i: 2,
      "|": 2,
      "\xB0": 3
    },
    capHeight: 5,
    height: 6,
    above: 0
  },
  large: {
    defaultWidth: 4,
    widths: {
      " ": 2,
      "!": 2,
      "#": 6,
      "&": 5,
      "'": 2,
      "(": 3,
      ")": 3,
      "*": 5,
      ",": 2,
      ".": 2,
      ":": 2,
      ";": 2,
      "@": 5,
      G: 5,
      H: 5,
      M: 6,
      N: 5,
      O: 5,
      Q: 5,
      W: 6,
      "`": 3,
      m: 6,
      w: 6,
      "|": 2,
      \u00DF: 6,
      "\u20AC": 5
    },
    capHeight: 7,
    height: 8,
    above: 1
  },
  "matrix-light6": {
    defaultWidth: 4,
    widths: {
      1: 3,
      " ": 2,
      "!": 2,
      "#": 6,
      "&": 5,
      "'": 2,
      "(": 3,
      ")": 3,
      ",": 2,
      ".": 2,
      ":": 2,
      ";": 2,
      "@": 5,
      G: 5,
      H: 5,
      I: 2,
      M: 6,
      N: 5,
      O: 5,
      Q: 5,
      W: 6,
      "`": 3,
      i: 2,
      l: 2,
      m: 6,
      w: 6,
      "|": 2,
      "~": 5,
      \u00DF: 5
    },
    capHeight: 5,
    height: 6,
    above: 0
  },
  "matrix-chunky8x6": {
    defaultWidth: 6,
    widths: {},
    capHeight: 7,
    height: 8,
    above: 1
  }
};
FONT_METRICS.bold = {
  ...FONT_METRICS.small,
  widths: {
    ...FONT_METRICS.small.widths,
    ...Object.fromEntries([..."0123456789"].map((digit) => [digit, 6])),
    "-": 3
  }
};
function fontMetrics(font) {
  if (font && FONT_METRICS[font]) {
    return FONT_METRICS[font];
  }
  if (font && /8/.test(font)) {
    return FONT_METRICS["matrix-chunky8x6"];
  }
  if (font && /6/.test(font)) {
    return FONT_METRICS["matrix-light6"];
  }
  return FONT_METRICS.small;
}
function textWidth(text, font) {
  var _a;
  const metrics = fontMetrics(font);
  let width = 0;
  for (const char of text) {
    width += (_a = metrics.widths[char]) != null ? _a : metrics.defaultWidth;
  }
  return Math.max(width - 1, 0);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  FONT_METRICS,
  fontMetrics,
  textWidth
});
//# sourceMappingURL=fonts.js.map
