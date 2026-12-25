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
var areas_exports = {};
__export(areas_exports, {
  ICON_WIDTH: () => ICON_WIDTH,
  MAX_INTERVAL: () => MAX_INTERVAL,
  MIN_INTERVAL: () => MIN_INTERVAL,
  SCROLL_GAP: () => SCROLL_GAP,
  SCROLL_HOLD_MS: () => SCROLL_HOLD_MS,
  SCROLL_SPEED: () => SCROLL_SPEED,
  clockText: () => clockText,
  contentDuration: () => contentDuration,
  contentElement: () => contentElement,
  normalizeAreas: () => normalizeAreas,
  pixelsPerSecond: () => pixelsPerSecond,
  resolveArea: () => resolveArea,
  resolvePage: () => resolvePage,
  usesClock: () => usesClock,
  visibleAreas: () => visibleAreas
});
module.exports = __toCommonJS(areas_exports);
var import_model = require("./model");
var import_resolve = require("./resolve");
var import_fonts = require("./fonts");
var import_render = require("./render");
const SCROLL_SPEED = { slow: 50, normal: 100, fast: 200 };
const PIXELS_PER_SECOND = 21;
const SCROLL_HOLD_MS = 1e3;
const SCROLL_GAP = 8;
function pixelsPerSecond(percent = 100) {
  return PIXELS_PER_SECOND * percent / 100;
}
const MIN_INTERVAL = 2;
const MAX_INTERVAL = 600;
const MAX_CONTENTS = 12;
const ICON_WIDTH = 8;
const ICON_GAP = 2;
const KINDS = ["text", "iconText", "icon", "progress", "chart"];
const SOURCES = ["state", "text", "time", "date", "weekday", "input", "history"];
function oneOf(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}
function text(value, max = 400) {
  return typeof value === "string" && value !== "" ? value.slice(0, max) : void 0;
}
function normalizeContent(raw) {
  var _a, _b, _c;
  if (!raw || typeof raw !== "object") {
    return void 0;
  }
  const c = raw;
  const id = typeof c.id === "string" ? c.id.trim() : "";
  if (!import_model.ELEMENT_ID_PATTERN.test(id)) {
    return void 0;
  }
  const result = {
    id,
    kind: oneOf(c.kind, KINDS, "text"),
    source: oneOf(c.source, SOURCES, "state"),
    scroll: oneOf(c.scroll, ["auto", "always", "never"], "auto"),
    speed: oneOf(c.speed, ["slow", "normal", "fast"], "normal"),
    unit: c.unit !== false
  };
  const checked = (0, import_model.normalizeElement)({ ...c, id, type: "text", box: [0, 0, 1, 1] }, 1, 1);
  const range = (0, import_model.normalizeElement)({ ...c, id, type: "progress", box: [0, 0, 1, 1] }, 1, 1);
  if ((checked == null ? void 0 : checked.type) === "text") {
    result.color = checked.color;
    result.decimals = checked.decimals;
    result.thresholds = checked.thresholds;
  }
  if ((range == null ? void 0 : range.type) === "progress") {
    result.min = range.min;
    result.max = range.max;
  }
  result.oid = (_a = text(c.oid)) == null ? void 0 : _a.trim();
  result.text = text(c.text);
  result.before = text(c.before, 100);
  result.after = text(c.after, 100);
  result.icon = (_b = text(c.icon, 100)) == null ? void 0 : _b.trim();
  result.historyInstance = (_c = text(c.historyInstance, 100)) == null ? void 0 : _c.trim();
  for (const key of Object.keys(result)) {
    if (result[key] === void 0) {
      delete result[key];
    }
  }
  return result;
}
function normalizeAreas(raw) {
  var _a;
  const areas = [];
  const areaIds = /* @__PURE__ */ new Set();
  const contentIds = /* @__PURE__ */ new Set();
  for (const entry of Array.isArray(raw) ? raw : []) {
    const a = entry != null ? entry : {};
    const id = typeof a.id === "string" ? a.id.trim() : "";
    if (!import_model.ELEMENT_ID_PATTERN.test(id) || areaIds.has(id) || areas.length >= import_model.MAX_ELEMENTS) {
      continue;
    }
    const contents = [];
    for (const rawContent of Array.isArray(a.contents) ? a.contents : []) {
      const content = normalizeContent(rawContent);
      if (content && !contentIds.has(content.id) && contents.length < MAX_CONTENTS) {
        contentIds.add(content.id);
        contents.push(content);
      }
    }
    const places = {};
    for (const [key, value] of Object.entries((_a = a.places) != null ? _a : {})) {
      const size = (0, import_model.parseSizeKey)(key);
      if (size && value && typeof value === "object") {
        places[key] = {
          box: (0, import_model.clampBox)(value.box, size.width, size.height),
          ...value.hidden === true ? { hidden: true } : {}
        };
      }
    }
    const interval = Number(a.interval);
    areaIds.add(id);
    areas.push({
      id,
      interval: Number.isFinite(interval) ? Math.min(Math.max(interval, MIN_INTERVAL), MAX_INTERVAL) : 5,
      align: oneOf(a.align, ["start", "center", "end"], "center"),
      contents,
      places
    });
  }
  return areas;
}
function visibleAreas(areas, size) {
  return areas.filter((a) => a.contents.length > 0 && a.places[size] && !a.places[size].hidden);
}
function usesClock(areas) {
  return areas.some((a) => a.contents.some((c) => c.source === "time" || c.source === "date" || c.source === "weekday"));
}
function clockText(source, now, lang) {
  const two = (n) => String(n).padStart(2, "0");
  if (source === "time") {
    return `${two(now.getHours())}:${two(now.getMinutes())}`;
  }
  if (source === "date") {
    return lang === "en" ? `${two(now.getMonth() + 1)}/${two(now.getDate())}` : `${two(now.getDate())}.${two(now.getMonth() + 1)}.`;
  }
  return now.toLocaleDateString(lang || "en", { weekday: "long" });
}
function contentElement(content, box = [0, 0, 1, 1]) {
  var _a;
  const base = { id: content.id, box, ...content.color ? { color: content.color } : {} };
  if (content.kind === "icon") {
    return {
      ...base,
      type: "icon",
      source: "static",
      icon: (_a = content.icon) != null ? _a : "",
      ...content.source === "state" && content.oid ? { oid: content.oid } : {},
      thresholds: content.thresholds
    };
  }
  if (content.kind === "progress") {
    return {
      ...base,
      type: "progress",
      source: content.source === "input" ? "input" : "state",
      oid: content.oid,
      min: content.min,
      max: content.max,
      thresholds: content.thresholds
    };
  }
  if (content.kind === "chart") {
    return {
      ...base,
      type: "chart",
      source: content.source === "history" ? "history" : content.source === "input" ? "input" : "state",
      chartType: "bar",
      historyInstance: content.historyInstance,
      oid: content.oid,
      mode: "last"
    };
  }
  return {
    ...base,
    type: "text",
    source: content.source === "state" || content.source === "input" ? content.source : "static",
    text: content.source === "state" && content.unit !== false ? "%s %u" : "%s",
    oids: content.source === "state" && content.oid ? [content.oid] : void 0,
    decimals: content.decimals,
    valign: "center",
    textCase: "asTyped",
    thresholds: content.thresholds
  };
}
function resolveArea(area, content, size, ctx, clock) {
  var _a, _b, _c, _d, _e, _f;
  const box = area.places[size].box;
  if (content.kind !== "text" && content.kind !== "iconText") {
    return { elements: [(0, import_resolve.resolveElement)(contentElement(content, box), ctx)], scrollMs: 0 };
  }
  const elements = [];
  let [x, , w] = box;
  const [, y, , h] = box;
  const element = contentElement(content, box);
  const resolved = (0, import_resolve.resolveElement)(element, ctx);
  let value = ((_a = resolved.text) != null ? _a : "").trim();
  if (content.source === "text") {
    value = (_b = content.text) != null ? _b : "";
  } else if (isEmptyInput(content, ctx)) {
    value = "";
  } else if (content.source === "time" || content.source === "date" || content.source === "weekday") {
    value = clockText(content.source, clock.now, clock.lang);
  }
  const shown = `${(_c = content.before) != null ? _c : ""}${value}${(_d = content.after) != null ? _d : ""}`;
  const small = (0, import_fonts.textWidth)(shown, "small");
  const hasIcon = content.kind === "iconText" && !!content.icon && w > ICON_WIDTH + ICON_GAP && h >= ICON_WIDTH;
  const doubled = content.scroll !== "always" && (0, import_render.fitsDoubled)(shown, hasIcon ? w - ICON_WIDTH - ICON_GAP : w, h);
  const font = content.scroll === "always" && h >= 10 ? "matrix-chunky8x6" : "small";
  const width = doubled ? small * 2 : (0, import_fonts.textWidth)(shown, font);
  let align = area.align;
  if (hasIcon) {
    const offset = ICON_WIDTH + ICON_GAP;
    const free = w - offset - width;
    const start = free <= 0 || align === "start" ? x : align === "end" ? x + free : x + Math.floor(free / 2);
    elements.push({
      element: {
        id: `${content.id}-i`,
        type: "icon",
        box: [start, y + Math.floor((h - ICON_WIDTH) / 2), ICON_WIDTH, ICON_WIDTH],
        source: "static",
        icon: (_e = content.icon) != null ? _e : ""
      },
      icon: content.icon
    });
    w -= start - x + offset;
    x = start + offset;
    align = "start";
  }
  const scrolls = content.scroll === "always" || content.scroll !== "never" && width > w;
  const speed = SCROLL_SPEED[(_f = content.speed) != null ? _f : "normal"];
  if (shown.trim()) {
    elements.push({
      ...resolved,
      element: {
        ...element,
        box: [x, y, w, h],
        font,
        align: scrolls || width > w ? "start" : align,
        scroll: scrolls ? "always" : "never",
        speed,
        ...doubled ? { scale: 2 } : {}
      },
      text: shown
    });
  }
  return {
    elements,
    scrollMs: scrolls ? SCROLL_HOLD_MS + Math.ceil((width + SCROLL_GAP) / pixelsPerSecond(speed) * 1e3) : 0,
    text: shown
  };
}
function contentDuration(area, scrollMs) {
  const interval = area.interval * 1e3;
  return scrollMs > 0 ? Math.ceil(interval / scrollMs) * scrollMs : interval;
}
function isEmptyInput(content, ctx) {
  const value = content.source === "input" ? ctx.input(content.id) : 0;
  return value === void 0 || value === null || value === "";
}
function shorten(value, width) {
  let result = value;
  while (result && (0, import_fonts.textWidth)(result, "small") > width) {
    result = [...result].slice(0, -1).join("");
  }
  return result.trimEnd();
}
function classicTexts(elements, width) {
  const warnings = [];
  let scrolling = false;
  const result = elements.map((r) => {
    const e = r.element;
    if (e.type !== "text" || !r.text) {
      return r;
    }
    const full = e.box[0] <= ICON_WIDTH + ICON_GAP && e.box[0] + e.box[2] === width;
    if (e.scroll === "always" && full && !scrolling) {
      scrolling = true;
      return { ...r, element: { ...e, font: "small" } };
    }
    const text2 = shorten(r.text, e.box[2]);
    if (text2 !== r.text.trimEnd()) {
      warnings.push(`"${r.text}" is too long for its area and is cut off`);
    }
    return { ...r, text: text2, element: { ...e, font: "small", scroll: "never" } };
  });
  return { elements: result, warnings };
}
function resolvePage(areas, states, options) {
  var _a;
  const { size, regions, ctx, now, lang } = options;
  const clock = { now: new Date(now), lang };
  const page = { elements: [], wait: false, warnings: [] };
  const later = (time) => {
    page.next = page.next === void 0 ? time : Math.min(page.next, time);
  };
  for (const area of visibleAreas(areas, size)) {
    const filled = area.contents.filter((c) => !isEmptyInput(c, ctx));
    const contents = filled.length ? filled : area.contents.slice(0, 1);
    const state = (_a = states.get(area.id)) != null ? _a : { index: 0, since: now };
    states.set(area.id, state);
    state.index %= contents.length;
    const [, , , height] = area.places[size].box;
    let resolved = resolveArea(area, contents[state.index], size, ctx, clock);
    if (contents.length > 1 && now >= state.since + contentDuration(area, resolved.scrollMs)) {
      state.index = (state.index + 1) % contents.length;
      state.since = now;
      state.text = void 0;
      state.changed = void 0;
      resolved = resolveArea(area, contents[state.index], size, ctx, clock);
    }
    if (state.text !== void 0 && state.text !== resolved.text) {
      state.changed = now;
      if (resolved.scrollMs) {
        state.since = now;
      }
    }
    state.text = resolved.text;
    let repeat = 0;
    if (resolved.scrollMs && contents.length === 1) {
      const calm = state.changed === void 0 ? now : state.changed + resolved.scrollMs;
      if (calm <= now) {
        repeat = 1;
      } else {
        later(calm);
      }
    }
    page.wait || (page.wait = repeat > 0);
    if (contents.length > 1) {
      later(state.since + contentDuration(area, resolved.scrollMs));
    }
    if (height < 5 && resolved.text) {
      page.warnings.push(`area "${area.id}" is too low for a text`);
      continue;
    }
    page.elements.push(
      ...resolved.elements.map(
        (r) => resolved.scrollMs && r.element.type === "text" ? { ...r, element: { ...r.element, repeat } } : r
      )
    );
  }
  if (usesClock(areas)) {
    later((Math.floor(now / 6e4) + 1) * 6e4);
  }
  if (!regions) {
    const classic = classicTexts(page.elements, Number(size.split("x")[0]));
    page.elements = classic.elements;
    page.warnings.push(...classic.warnings);
    page.wait && (page.wait = page.elements.some((r) => r.element.type === "text" && r.element.scroll === "always"));
  }
  return page;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ICON_WIDTH,
  MAX_INTERVAL,
  MIN_INTERVAL,
  SCROLL_GAP,
  SCROLL_HOLD_MS,
  SCROLL_SPEED,
  clockText,
  contentDuration,
  contentElement,
  normalizeAreas,
  pixelsPerSecond,
  resolveArea,
  resolvePage,
  usesClock,
  visibleAreas
});
//# sourceMappingURL=areas.js.map
