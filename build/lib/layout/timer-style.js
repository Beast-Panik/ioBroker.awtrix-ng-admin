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
var timer_style_exports = {};
__export(timer_style_exports, {
  RAINBOW_PREFIX: () => RAINBOW_PREFIX,
  TIMER_COLORS: () => TIMER_COLORS,
  TIMER_END_SECONDS: () => TIMER_END_SECONDS,
  framePath: () => framePath,
  isFrame: () => isFrame,
  rainbowColor: () => rainbowColor,
  rainbowGif: () => rainbowGif,
  rainbowIcon: () => rainbowIcon,
  rainbowPixels: () => rainbowPixels,
  timerElements: () => timerElements
});
module.exports = __toCommonJS(timer_style_exports);
var import_timer = require("./timer");
const TIMER_COLORS = {
  bar: ["#0A6B30", "#8C1A08"],
  frame: ["#45D483", "#FF3A18"]
};
const TIMER_END_SECONDS = 60;
const RAINBOW_PREFIX = "ioBrokerRainbow";
const RAINBOW_ROUND_MS = 2640;
function isFrame(style) {
  return style === "frame" || style === "rainbow";
}
function rainbowIcon(width, height) {
  return `${RAINBOW_PREFIX}${width}x${height}`;
}
function framePath(width, height) {
  const path = [];
  const middle = Math.floor(width / 2);
  for (let x = middle; x < width; x++) {
    path.push([x, 0]);
  }
  for (let y = 1; y < height; y++) {
    path.push([width - 1, y]);
  }
  for (let x = width - 2; x >= 0; x--) {
    path.push([x, height - 1]);
  }
  for (let y = height - 2; y > 0; y--) {
    path.push([0, y]);
  }
  for (let x = 0; x < middle; x++) {
    path.push([x, 0]);
  }
  return path;
}
function rainbowColor(part) {
  const channel = (offset) => {
    const k = (offset + part * 6) % 6;
    return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return [channel(5), channel(3), channel(1)];
}
function hex(color) {
  return `#${color.map((c) => c.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}
function dimmed(color, factor) {
  return hex([1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * factor)));
}
function rainbowPixels(width, height, now) {
  const pixels = new Array(width * height).fill(null);
  const path = framePath(width, height);
  const shift = now % RAINBOW_ROUND_MS / RAINBOW_ROUND_MS;
  path.forEach(([x, y], i) => pixels[y * width + x] = hex(rainbowColor((i / path.length + 1 - shift) % 1)));
  return pixels;
}
function runs(pixels, color) {
  const commands = [];
  for (const [x, y] of pixels) {
    const last = commands[commands.length - 1];
    if (last) {
      const [, left, top, w, h] = last;
      if (h === 1 && y === top && (x === left + w || x === left - 1)) {
        last[1] = Math.min(left, x);
        last[3]++;
        continue;
      }
      if (w === 1 && x === left && (y === top + h || y === top - 1)) {
        last[2] = Math.min(top, y);
        last[4]++;
        continue;
      }
    }
    commands.push(["rectFill", x, y, 1, 1, color]);
  }
  return commands;
}
function timerElements(timer, options, display, now, background) {
  var _a, _b, _c, _d;
  const style = (_a = options.style) != null ? _a : "bar";
  if (!timer || style === "none") {
    return [];
  }
  const { width, height } = display;
  const box = [0, 0, width, height];
  const draw = (commands) => commands.length ? [{ element: { id: "_timer", type: "draw", box }, commands }] : [];
  const left = (0, import_timer.secondsLeft)(timer, now);
  const part = Math.min(left / Math.max(timer.duration / 1e3, 1), 1);
  const colors = TIMER_COLORS[style === "bar" ? "bar" : "frame"];
  const color = left <= Math.min((_b = options.endSeconds) != null ? _b : TIMER_END_SECONDS, timer.duration / 3e3) ? (_c = options.endColor) != null ? _c : colors[1] : (_d = options.color) != null ? _d : colors[0];
  if (style === "bar") {
    const length = part * width;
    const full = Math.floor(length + 0.05);
    const rest = length - full;
    const commands = full ? [["rectFill", 0, 0, full, height, color]] : [];
    if (rest > 0.05 && !background) {
      commands.push(["rectFill", full, 0, 1, height, dimmed(color, rest)]);
    }
    return draw(commands);
  }
  const path = framePath(width, height);
  const gone = Math.round((1 - part) * (path.length / 2));
  if (style === "frame") {
    return draw(runs(path.slice(gone, path.length - gone), color));
  }
  if (!display.regions) {
    const pixels = rainbowPixels(width, height, now);
    return draw(
      path.slice(gone, path.length - gone).flatMap(([x, y]) => {
        var _a2;
        return runs([[x, y]], (_a2 = pixels[y * width + x]) != null ? _a2 : "#000000");
      })
    );
  }
  const empty = background != null ? background : "#000000";
  return [
    {
      element: { id: "_rainbow", type: "icon", source: "static", icon: "", box },
      icon: rainbowIcon(width, height)
    },
    ...draw([
      ...background ? [["rectFill", 1, 1, width - 2, height - 2, empty]] : [],
      ...runs(path.slice(0, gone), empty),
      ...runs(path.slice(path.length - gone), empty)
    ])
  ];
}
function compress(indexes, codeSize) {
  const clear = 1 << codeSize;
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  let size = codeSize + 1;
  let next = clear + 2;
  let table = /* @__PURE__ */ new Map();
  const write = (code) => {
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
    const key = prefix << 8 | index;
    const known = table.get(key);
    if (known !== void 0) {
      prefix = known;
      continue;
    }
    write(prefix);
    if (next === 4096) {
      write(clear);
      table = /* @__PURE__ */ new Map();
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
  const blocks = [];
  for (let i = 0; i < bytes.length; i += 255) {
    const block = bytes.slice(i, i + 255);
    blocks.push(block.length, ...block);
  }
  return [codeSize, ...blocks, 0];
}
function rainbowGif(width, height) {
  const path = framePath(width, height);
  const word = (n) => [n & 255, n >> 8];
  const colors = [[0, 0, 0], ...path.map((_, i) => rainbowColor(i / path.length))];
  const depth = Math.max(Math.ceil(Math.log2(colors.length)), 2);
  while (colors.length < 1 << depth) {
    colors.push([0, 0, 0]);
  }
  const step = 2;
  const frames = path.length / step;
  const delay = Math.max(Math.round(RAINBOW_ROUND_MS / frames / 10), 2);
  const bytes = [
    ...[..."GIF89a"].map((c) => c.charCodeAt(0)),
    ...word(width),
    ...word(height),
    240 | depth - 1,
    0,
    0,
    ...colors.flat(),
    // endless
    ...[33, 255, 11, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0]
  ];
  for (let frame = 0; frame < frames; frame++) {
    const indexes = new Array(width * height).fill(0);
    path.forEach(([x, y], i) => {
      indexes[y * width + x] = 1 + (i + path.length - frame * step) % path.length;
    });
    bytes.push(33, 249, 4, 4, ...word(delay), 0, 0);
    bytes.push(44, 0, 0, 0, 0, ...word(width), ...word(height), 0, ...compress(indexes, depth));
  }
  bytes.push(59);
  return Uint8Array.from(bytes);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  RAINBOW_PREFIX,
  TIMER_COLORS,
  TIMER_END_SECONDS,
  framePath,
  isFrame,
  rainbowColor,
  rainbowGif,
  rainbowIcon,
  rainbowPixels,
  timerElements
});
//# sourceMappingURL=timer-style.js.map
