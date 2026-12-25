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
var pixels_exports = {};
__export(pixels_exports, {
  pagePixels: () => pagePixels
});
module.exports = __toCommonJS(pixels_exports);
var import_areas = require("./areas");
var import_fonts = require("./fonts");
var import_glyphs = require("./glyphs");
var import_render = require("./render");
function pagePixels(elements, width, height, options) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
  const pixels = new Array(width * height).fill((_a = options.background) != null ? _a : null);
  for (const r of elements) {
    const e = r.element;
    const [x, y, w, h] = e.box;
    const color = (_b = r.color) != null ? _b : "#FFFFFF";
    const set = (px, py, value) => {
      if (value && px >= x && py >= y && px < x + w && py < y + h && px < width && py < height) {
        pixels[py * width + px] = value;
      }
    };
    const run = (commands, dx = 0, dy = 0) => {
      for (const command of commands) {
        const [op, a, b, c, d, fill] = command;
        if (op === "rectFill") {
          for (let py = b; py < b + d; py++) {
            for (let px = a; px < a + c; px++) {
              set(px + dx, py + dy, fill);
            }
          }
        } else if (op === "pixel") {
          set(a + dx, b + dy, c);
        }
      }
    };
    if (e.type === "text" && r.text) {
      const align = (_c = e.align) != null ? _c : "start";
      if (e.scale === 2) {
        run((0, import_render.doubledTextCommands)([0, 0, w, h], r.text, color, align), x, y);
        continue;
      }
      const font = e.font || "small";
      const [, left, top] = (0, import_render.textCommands)(e.box, r.text, color, font, align, (_d = e.valign) != null ? _d : "center").commands[0];
      const length = (0, import_fonts.textWidth)(r.text, font) + import_areas.SCROLL_GAP;
      const starts = [left];
      if (e.scroll === "always") {
        const speed = (0, import_areas.pixelsPerSecond)(e.speed);
        const round = import_areas.SCROLL_HOLD_MS + length / speed * 1e3;
        const offset = Math.floor(
          Math.max(options.elapsed(e.id) % round - import_areas.SCROLL_HOLD_MS, 0) * speed / 1e3
        );
        starts[0] = left - offset;
        starts.push(left - offset + length);
      }
      const metrics = (0, import_fonts.fontMetrics)(font);
      const chars = ((_e = r.pieces) != null ? _e : [{ text: r.text, color }]).flatMap(
        (piece) => [...piece.text].map((char) => [char, piece.color])
      );
      for (const start of starts) {
        let cursor = start;
        for (const [char, charColor] of chars) {
          const position = cursor;
          ((_f = (0, import_glyphs.glyphRows)(font, char)) != null ? _f : []).forEach((bits, row) => {
            for (let column = 0; bits >> column; column++) {
              if (bits >> column & 1) {
                set(position + column, top - 1 + row, charColor);
              }
            }
          });
          cursor += (_g = metrics.widths[char]) != null ? _g : metrics.defaultWidth;
        }
      }
    } else if (e.type === "draw") {
      run((_h = r.commands) != null ? _h : [], x, y);
    } else if (e.type === "progress") {
      run((0, import_render.progressCommands)(e.box, (_i = r.percent) != null ? _i : 0, color, (_j = e.trackColor) != null ? _j : "#333333"));
    } else if (e.type === "chart") {
      run((0, import_render.chartCommands)(e.box, (_k = r.values) != null ? _k : [], e.chartType, color));
    } else if (e.type === "icon") {
      const image = options.icon((_l = r.icon) != null ? _l : "");
      const dx = x + Math.floor((w - ((_m = image == null ? void 0 : image.width) != null ? _m : 0)) / 2);
      const dy = y + Math.floor((h - ((_n = image == null ? void 0 : image.height) != null ? _n : 0)) / 2);
      image == null ? void 0 : image.pixels.forEach((value, i) => set(dx + i % image.width, dy + Math.floor(i / image.width), value));
    }
  }
  return pixels;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  pagePixels
});
//# sourceMappingURL=pixels.js.map
