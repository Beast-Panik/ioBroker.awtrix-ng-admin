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
var pulse_exports = {};
__export(pulse_exports, {
  pulseColor: () => pulseColor,
  pulseDots: () => pulseDots,
  pulseIcon: () => pulseIcon,
  pulseLevel: () => pulseLevel
});
module.exports = __toCommonJS(pulse_exports);
var import_gif = require("./gif");
const FRAMES = 25;
const HOLD = 200;
const CACHE_SIZE = 50;
const cache = /* @__PURE__ */ new Map();
function pulseLevel(now) {
  return (1 - Math.cos(Math.PI * now / 1e3)) / 2;
}
function rgb(color) {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
}
function mix(color, background, level) {
  const from = rgb(background);
  return rgb(color).map((value, i) => Math.round(from[i] + (value - from[i]) * level));
}
function pulseColor(color, background, level) {
  return `#${mix(color, background, level).map((value) => value.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}
function pulseDots(commands) {
  const dots = [];
  for (const command of commands) {
    const [, x, y, w, h, color] = command;
    const above = dots.find(
      ({ box, color: c }) => box[0] === x && box[2] === w && box[1] + box[3] === y && c === color
    );
    if (above) {
      above.box[3] += h;
    } else {
      dots.push({ box: [x, y, w, h], color });
    }
  }
  return dots;
}
function pulseIcon(width, height, color, background, pulse) {
  const key = [width, height, color, background, pulse].join();
  let icon = cache.get(key);
  if (!icon) {
    const count = pulse === "loop" ? 2 * FRAMES : FRAMES;
    const start = pulse === "down" ? 1e3 : 0;
    const colors = Array.from(
      { length: count },
      (_, i) => mix(color, background, pulseLevel(start + (i + 0.5) * 1e3 / FRAMES))
    );
    const frames = colors.map((_, i) => ({
      indexes: new Array(width * height).fill(i),
      delay: pulse !== "loop" && i === count - 1 ? HOLD : 100 / FRAMES
    }));
    const bytes = (0, import_gif.encodeGif)(width, height, colors, frames, pulse === "loop");
    icon = `data:image/gif;base64,${btoa(String.fromCharCode(...bytes))}`;
    if (cache.size >= CACHE_SIZE) {
      cache.clear();
    }
    cache.set(key, icon);
  }
  return icon;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  pulseColor,
  pulseDots,
  pulseIcon,
  pulseLevel
});
//# sourceMappingURL=pulse.js.map
