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
var model_exports = {};
__export(model_exports, {
  ELEMENT_ID_PATTERN: () => ELEMENT_ID_PATTERN,
  LAYOUT_VERSION: () => LAYOUT_VERSION,
  MAX_ELEMENTS: () => MAX_ELEMENTS,
  STANDARD_SIZES: () => STANDARD_SIZES,
  clampBox: () => clampBox,
  copyVariant: () => copyVariant,
  hasLayout: () => hasLayout,
  layoutElements: () => layoutElements,
  normalizeElement: () => normalizeElement,
  normalizeLayout: () => normalizeLayout,
  parseSizeKey: () => parseSizeKey,
  sizeKey: () => sizeKey
});
module.exports = __toCommonJS(model_exports);
const LAYOUT_VERSION = 1;
const MAX_ELEMENTS = 16;
const STANDARD_SIZES = [
  { width: 32, height: 8, label: "TC001 (32\xD78)" },
  { width: 52, height: 16, label: "TC002 (52\xD716)" }
];
function sizeKey(width, height) {
  return `${width}x${height}`;
}
function parseSizeKey(key) {
  const match = /^(\d{1,4})x(\d{1,4})$/.exec(key);
  if (!match) {
    return void 0;
  }
  const width = Number(match[1]);
  const height = Number(match[2]);
  return width > 0 && height > 0 ? { width, height } : void 0;
}
function hasLayout(layout) {
  if (!layout || typeof layout !== "object") {
    return false;
  }
  const variants = layout.variants;
  if (!variants || typeof variants !== "object") {
    return false;
  }
  return Object.entries(variants).some(
    ([key, v]) => !!parseSizeKey(key) && !!v && (Array.isArray(v.elements) && v.elements.length > 0 || !!v.background || !!v.effect)
  );
}
const ELEMENT_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
function color(value) {
  return typeof value === "string" && HEX_COLOR.test(value.trim()) ? value.trim().toUpperCase() : void 0;
}
function int(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}
function optNumber(value) {
  if (value === null || value === void 0 || value === "") {
    return void 0;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : void 0;
}
function str(value) {
  if (typeof value === "string") {
    return value;
  }
  return typeof value === "number" || typeof value === "boolean" ? String(value) : "";
}
function oneOf(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}
function thresholds(value) {
  if (!value || typeof value !== "object") {
    return void 0;
  }
  const result = {};
  for (const key of ["below", "above"]) {
    const rule = value[key];
    const limit = optNumber(rule == null ? void 0 : rule.value);
    if (rule && limit !== void 0) {
      result[key] = { value: limit };
      const c = color(rule.color);
      if (c) {
        result[key].color = c;
      }
      if (typeof rule.icon === "string" && rule.icon.trim()) {
        result[key].icon = rule.icon.trim();
      }
    }
  }
  return result.below || result.above ? result : void 0;
}
function clampBox(box, width, height) {
  const b = Array.isArray(box) ? box : [];
  const w = Math.min(Math.max(int(b[2], 1), 1), width);
  const h = Math.min(Math.max(int(b[3], 1), 1), height);
  const x = Math.min(Math.max(int(b[0], 0), 0), width - w);
  const y = Math.min(Math.max(int(b[1], 0), 0), height - h);
  return [x, y, w, h];
}
function normalizeElement(raw, width, height) {
  if (!raw || typeof raw !== "object") {
    return void 0;
  }
  const e = raw;
  const id = str(e.id).trim();
  if (!ELEMENT_ID_PATTERN.test(id)) {
    return void 0;
  }
  const box = clampBox(e.box, width, height);
  const base = { id, box, ...color(e.color) ? { color: color(e.color) } : {} };
  const oids = (Array.isArray(e.oids) ? e.oids : []).map((o) => str(o).trim()).filter(Boolean).slice(0, 9);
  const oid = str(e.oid).trim() || void 0;
  const th = thresholds(e.thresholds);
  switch (e.type) {
    case "text": {
      const decimals = optNumber(e.decimals);
      const result = {
        ...base,
        type: "text",
        source: oneOf(e.source, ["static", "state", "app", "input"], "static"),
        text: str(e.text),
        align: oneOf(e.align, ["start", "center", "end"], "start"),
        valign: oneOf(e.valign, ["start", "center", "end"], "center"),
        scroll: oneOf(e.scroll, ["auto", "never", "always"], "auto"),
        textCase: oneOf(e.textCase, ["inherit", "upper", "asTyped"], "inherit")
      };
      if (oids.length) {
        result.oids = oids;
      }
      if (decimals !== void 0) {
        result.decimals = Math.min(Math.max(Math.round(decimals), 0), 6);
      }
      if (typeof e.font === "string" && e.font.trim()) {
        result.font = e.font.trim();
      }
      if (th) {
        result.thresholds = th;
      }
      return result;
    }
    case "icon": {
      const result = {
        ...base,
        type: "icon",
        source: oneOf(e.source, ["static", "state", "app", "input"], "static"),
        icon: str(e.icon).trim()
      };
      if (oid) {
        result.oid = oid;
      }
      if (th) {
        result.thresholds = th;
      }
      return result;
    }
    case "progress": {
      const result = {
        ...base,
        type: "progress",
        source: oneOf(e.source, ["static", "state", "app", "input"], "static")
      };
      const value = optNumber(e.value);
      if (value !== void 0) {
        result.value = value;
      }
      if (oid) {
        result.oid = oid;
      }
      const min = optNumber(e.min);
      const max = optNumber(e.max);
      if (min !== void 0 && max !== void 0 && min < max) {
        result.min = min;
        result.max = max;
      }
      const track = color(e.trackColor);
      if (track) {
        result.trackColor = track;
      }
      if (th) {
        result.thresholds = th;
      }
      return result;
    }
    case "chart": {
      const result = {
        ...base,
        type: "chart",
        source: oneOf(e.source, ["history", "state", "app", "input"], "history"),
        chartType: oneOf(e.chartType, ["line", "bar"], "line")
      };
      if (typeof e.historyInstance === "string" && e.historyInstance.trim()) {
        result.historyInstance = e.historyInstance.trim();
      }
      if (oid) {
        result.oid = oid;
      }
      result.mode = oneOf(e.mode, ["last", "aggregate"], "last");
      if (result.mode === "aggregate") {
        result.aggregation = oneOf(e.aggregation, ["average", "min", "max", "count"], "average");
        const step = optNumber(e.step);
        result.step = step !== void 0 && step >= 1 ? Math.round(step) : 3600;
      }
      const count = optNumber(e.count);
      if (count !== void 0 && count >= 1) {
        result.count = Math.min(Math.round(count), 128);
      }
      const min = optNumber(e.min);
      const max = optNumber(e.max);
      if (min !== void 0 && max !== void 0 && min < max) {
        result.min = min;
        result.max = max;
      }
      return result;
    }
    case "rect":
      return { ...base, type: "rect", fill: e.fill === true };
    case "line":
      return { ...base, type: "line", flip: e.flip === true };
    default:
      return void 0;
  }
}
function normalizeLayout(raw) {
  const layout = { version: LAYOUT_VERSION, variants: {} };
  if (!raw || typeof raw !== "object") {
    return layout;
  }
  const variants = raw.variants;
  if (!variants || typeof variants !== "object") {
    return layout;
  }
  for (const [key, value] of Object.entries(variants)) {
    const size = parseSizeKey(key);
    if (!size || !value || typeof value !== "object") {
      continue;
    }
    const v = value;
    const ids = /* @__PURE__ */ new Set();
    const elements = [];
    for (const rawElement of Array.isArray(v.elements) ? v.elements : []) {
      const element = normalizeElement(rawElement, size.width, size.height);
      if (element && !ids.has(element.id) && elements.length < MAX_ELEMENTS) {
        ids.add(element.id);
        elements.push(element);
      }
    }
    const variant = { elements };
    const bg = color(v.background);
    if (bg) {
      variant.background = bg;
    }
    for (const key2 of ["effect", "overlay", "font"]) {
      if (typeof v[key2] === "string" && v[key2].trim()) {
        variant[key2] = v[key2].trim();
      }
    }
    layout.variants[key] = variant;
  }
  return layout;
}
function layoutElements(layout) {
  const result = /* @__PURE__ */ new Map();
  for (const variant of Object.values(layout.variants)) {
    for (const element of variant.elements) {
      if (!result.has(element.id)) {
        result.set(element.id, element);
      }
    }
  }
  return result;
}
function copyVariant(variant, from, to) {
  const dx = Math.floor((to.width - from.width) / 2);
  const dy = Math.floor((to.height - from.height) / 2);
  const copy = JSON.parse(JSON.stringify(variant));
  copy.elements = copy.elements.map((element) => ({
    ...element,
    box: clampBox([element.box[0] + dx, element.box[1] + dy, element.box[2], element.box[3]], to.width, to.height)
  }));
  return copy;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ELEMENT_ID_PATTERN,
  LAYOUT_VERSION,
  MAX_ELEMENTS,
  STANDARD_SIZES,
  clampBox,
  copyVariant,
  hasLayout,
  layoutElements,
  normalizeElement,
  normalizeLayout,
  parseSizeKey,
  sizeKey
});
//# sourceMappingURL=model.js.map
