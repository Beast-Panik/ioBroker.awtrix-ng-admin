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
var gif_exports = {};
__export(gif_exports, {
  encodeGif: () => encodeGif
});
module.exports = __toCommonJS(gif_exports);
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
function encodeGif(width, height, colors, frames, endless) {
  const word = (n) => [n & 255, n >> 8];
  const ascii = (text) => [...text].map((c) => c.charCodeAt(0));
  const depth = Math.max(Math.ceil(Math.log2(colors.length)), 2);
  const table = Array.from({ length: 1 << depth }, (_, i) => {
    var _a;
    return (_a = colors[i]) != null ? _a : [0, 0, 0];
  });
  const bytes = [
    ...ascii("GIF89a"),
    ...word(width),
    ...word(height),
    240 | depth - 1,
    0,
    0,
    ...table.flat(),
    ...endless ? [33, 255, 11, ...ascii("NETSCAPE2.0"), 3, 1, 0, 0, 0] : []
  ];
  for (const { indexes, delay } of frames) {
    bytes.push(33, 249, 4, 4, ...word(delay), 0, 0);
    bytes.push(44, 0, 0, 0, 0, ...word(width), ...word(height), 0, ...compress(indexes, depth));
  }
  bytes.push(59);
  return Uint8Array.from(bytes);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  encodeGif
});
//# sourceMappingURL=gif.js.map
