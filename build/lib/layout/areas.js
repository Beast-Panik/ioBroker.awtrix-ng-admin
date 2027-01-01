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
  contentDuration: () => contentDuration,
  contentElement: () => contentElement,
  isClockKind: () => isClockKind,
  isClockSource: () => isClockSource,
  isOutdated: () => isOutdated,
  normalizeAreas: () => normalizeAreas,
  pixelsPerSecond: () => pixelsPerSecond,
  resolveArea: () => resolveArea,
  resolvePage: () => resolvePage,
  ticks: () => ticks,
  usesClock: () => usesClock,
  usesTimer: () => usesTimer,
  visibleAreas: () => visibleAreas
});
module.exports = __toCommonJS(areas_exports);
var import_model = require("./model");
var import_resolve = require("./resolve");
var import_fonts = require("./fonts");
var import_render = require("./render");
var import_glyphs = require("./glyphs");
var import_clock = require("./clock");
var import_timer = require("./timer");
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
const MAX_AGE_MINUTES = 10080;
const OUTDATED_VALUE = "--";
const ICON_WIDTH = 8;
const ICON_GAP = 2;
const KINDS = ["text", "iconText", "icon", "progress", "chart"];
const MEDIUM_FONT = "matrix-chunky8x6";
const BOLD_FONT = "bold";
const SOURCES = ["state", "text", "time", "date", "weekday", "timer", "input", "history"];
function oneOf(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}
function text(value, max = 400) {
  return typeof value === "string" && value !== "" ? value.slice(0, max) : void 0;
}
function isClockSource(source) {
  return source === "time" || source === "date" || source === "weekday";
}
function isClockKind(kind) {
  return !KINDS.includes(kind);
}
function ticks(content) {
  var _a;
  if (content.source === "timer") {
    return content.kind === "progress" || content.kind !== "icon" && ((_a = content.timerText) != null ? _a : "left") === "left";
  }
  if (content.source !== "time" || content.kind === "icon") {
    return false;
  }
  return content.kind === "seconds" || !!content.seconds || content.kind !== "binary" && !!content.blink;
}
function outdatedAt(content, state) {
  const applies = content.source === "state" && (content.kind === "text" || content.kind === "iconText");
  return applies && content.maxAge && (state == null ? void 0 : state.ts) ? state.ts + content.maxAge * 6e4 : void 0;
}
function isOutdated(content, state, now) {
  const at = outdatedAt(content, state);
  return at !== void 0 && now >= at;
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
  const source = oneOf(c.source, SOURCES, "state");
  const kinds = isClockSource(source) ? [...KINDS, ...import_clock.CLOCK_KINDS[source]] : KINDS;
  const result = {
    id,
    kind: oneOf(c.kind, kinds, "text"),
    source,
    scroll: oneOf(c.scroll, ["auto", "always", "never"], "auto"),
    speed: oneOf(c.speed, ["slow", "normal", "fast"], "normal"),
    unit: c.unit !== false,
    ...isClockSource(source) ? (0, import_clock.normalizeClockOptions)(c) : {}
  };
  if (["small", "bold", "medium", "large"].includes(c.size)) {
    result.size = c.size;
  }
  if (source === "state" && typeof c.maxAge === "number" && c.maxAge > 0) {
    result.maxAge = Math.min(Math.max(Math.round(c.maxAge), 1), MAX_AGE_MINUTES);
  }
  if (source === "timer") {
    if (result.kind === "chart") {
      result.kind = "text";
    }
    if (c.timerText === "name" || c.timerText === "end") {
      result.timerText = c.timerText;
    }
  }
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
  for (const key of ["before", "after"]) {
    const color = c[`${key}Color`];
    if (typeof color === "string" && /^#[0-9A-Fa-f]{6}$/.test(color)) {
      result[`${key}Color`] = color.toUpperCase();
    }
    const size = c[`${key}Size`];
    if (size === "bottom" || size === "top") {
      result[`${key}Size`] = size;
    }
  }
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
  return areas.some((a) => a.contents.some((c) => isClockSource(c.source)));
}
function usesTimer(areas) {
  return areas.some((a) => a.contents.some((c) => c.source === "timer"));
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
      source: content.source === "input" || content.source === "timer" ? "input" : "state",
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
    source: content.source === "state" ? "state" : ["input", "timer"].includes(content.source) ? "input" : "static",
    text: content.source === "state" && content.unit !== false ? "%s %u" : "%s",
    oids: content.source === "state" && content.oid ? [content.oid] : void 0,
    decimals: content.decimals,
    valign: "center",
    textCase: "asTyped",
    thresholds: content.thresholds
  };
}
function textParts(content, value, now, small) {
  const extra = (key) => {
    var _a;
    const size = content[`${key}Size`];
    return {
      text: (_a = content[key]) != null ? _a : "",
      color: content[`${key}Color`],
      ...small && (size === "bottom" || size === "top") ? { small: size } : {}
    };
  };
  return [
    extra("before"),
    ...content.source === "time" ? (0, import_clock.timeParts)(now, content, small && isSmall(content.secondsSize)) : [{ text: value }],
    extra("after")
  ].filter((part) => part.text);
}
function timerValue(content, ctx, clock) {
  var _a, _b;
  const { timer } = ctx;
  if (!timer) {
    return "";
  }
  switch (content.timerText) {
    case "name":
      return (_b = (_a = timer.label) != null ? _a : timer.deviceName) != null ? _b : "Timer";
    case "end":
      return (0, import_clock.clockText)("time", new Date(timer.end), clock.lang, {});
    default:
      return (0, import_timer.formatLeft)((0, import_timer.secondsLeft)(timer, clock.now.getTime()));
  }
}
function isDigits(content) {
  var _a;
  return content.source === "time" || content.source === "timer" && ((_a = content.timerText) != null ? _a : "left") !== "name";
}
function isSmall(size) {
  return size === "bottom" || size === "top";
}
function fitSmallParts(content, value, now, width, height) {
  var _a;
  const size = (_a = content.size) != null ? _a : "auto";
  const parts = textParts({ ...content, leadingZero: true }, value, now, true);
  if (size === "small" || size === "bold" || !parts.some((part) => part.small) || parts.every((part) => part.small)) {
    return void 0;
  }
  const styles = [
    ...size !== "medium" ? [
      { font: "small", scale: 2, tight: false },
      ...isDigits(content) ? [{ font: "small", scale: 2, tight: true }] : []
    ] : [],
    { font: MEDIUM_FONT, scale: 1, tight: false }
  ];
  return styles.find(
    (style) => height >= (style.scale === 2 ? (0, import_fonts.fontMetrics)("small").capHeight * 2 : 8) && (0, import_clock.partsWidth)(parts, style) <= width && parts.every((part) => (0, import_clock.canDraw)(part.text, part.small ? "small" : style.font))
  );
}
function resolveArea(area, content, size, ctx, clock) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i;
  if (clock.once && content.blink && !content.fade) {
    content = { ...content, blink: void 0 };
  }
  const box = area.places[size].box;
  const { timer } = ctx;
  if (content.source === "timer" && timer) {
    const left = (0, import_timer.secondsLeft)(timer, clock.now.getTime());
    ctx = { ...ctx, input: () => left };
    content = { ...content, min: 0, max: Math.max(timer.duration / 1e3, 1) };
  }
  if (isClockKind(content.kind)) {
    const commands = (0, import_clock.clockCommands)(content.kind, box, area.align, clock, content);
    return commands ? { elements: [{ element: { id: content.id, type: "draw", box }, commands }], scrollMs: 0 } : { elements: [], scrollMs: 0, problem: "small" };
  }
  if (content.kind !== "text" && content.kind !== "iconText") {
    return { elements: [(0, import_resolve.resolveElement)(contentElement(content, box), ctx)], scrollMs: 0 };
  }
  const elements = [];
  let [x, , w] = box;
  const [, y, , h] = box;
  const element = contentElement(content, box);
  let resolved = (0, import_resolve.resolveElement)(element, ctx);
  let value = ((_a = resolved.text) != null ? _a : "").trim();
  if (content.source === "text") {
    value = (_b = content.text) != null ? _b : "";
  } else if (isEmptyInput(content, ctx)) {
    value = "";
  } else if (content.source === "timer") {
    value = timerValue(content, ctx, clock);
  } else if (isClockSource(content.source)) {
    value = (0, import_clock.clockText)(content.source, clock.now, clock.lang, content);
  } else if (content.oid && isOutdated(content, ctx.state(content.oid), clock.now.getTime())) {
    value = OUTDATED_VALUE;
    content = { ...content, after: void 0 };
    resolved = { ...resolved, color: (_c = content.color) != null ? _c : "#FFFFFF" };
  }
  const shown = `${(_d = content.before) != null ? _d : ""}${value}${(_e = content.after) != null ? _e : ""}`;
  const small = (0, import_fonts.textWidth)(shown, "small");
  const hasIcon = content.kind === "iconText" && !!content.icon && w > ICON_WIDTH + ICON_GAP && h >= ICON_WIDTH;
  const room = hasIcon ? w - ICON_WIDTH - ICON_GAP : w;
  const moving = ticks(content) ? "never" : (_f = content.scroll) != null ? _f : "auto";
  const wanted = (_g = content.size) != null ? _g : "auto";
  const wantsDouble = moving !== "always" && (wanted === "auto" || wanted === "large");
  const mini = moving === "always" ? void 0 : fitSmallParts(content, value, clock.now, room, h);
  const tight = mini ? mini.tight : wantsDouble && isDigits(content) && h >= 10 && !(0, import_render.fitsDoubled)(shown, room, h) && (0, import_clock.drawnWidth)(shown, "small", 2, true) <= room;
  const doubled = mini ? mini.scale === 2 : tight || wantsDouble && (0, import_render.fitsDoubled)(shown, room, h);
  const fitsMedium = h >= 8 && (moving !== "never" || (0, import_fonts.textWidth)(shown, MEDIUM_FONT) <= room);
  const medium = !doubled && (!!mini || fitsMedium) && (!!mini || wanted === "medium" || wanted === "large" || wanted === "auto" && moving === "always" && h >= 10);
  const bold = wanted === "bold" && moving !== "always" && (0, import_clock.drawnWidth)(shown, BOLD_FONT) <= room && [...shown].every((char) => {
    var _a2;
    return char === " " || !!((_a2 = (0, import_glyphs.glyphRows)(BOLD_FONT, char)) == null ? void 0 : _a2.length);
  });
  const font = medium ? MEDIUM_FONT : bold ? BOLD_FONT : "small";
  const parts = textParts(content, value, clock.now, !!mini);
  const drawnParts = (0, import_clock.partsWidth)(parts, { font, scale: doubled ? 2 : 1, tight });
  const width = mini ? drawnParts : tight ? (0, import_clock.drawnWidth)(shown, "small", 2, true) : doubled ? small * 2 : (0, import_fonts.textWidth)(shown, font);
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
        icon: (_h = content.icon) != null ? _h : ""
      },
      icon: content.icon
    });
    w -= start - x + offset;
    x = start + offset;
    align = "start";
  }
  const scrolls = moving === "always" || moving !== "never" && width > w;
  const speed = SCROLL_SPEED[(_i = content.speed) != null ? _i : "normal"];
  const colored = parts.some((part) => part.color !== void 0);
  const drawn = !scrolls && (!!mini || tight || bold || content.source === "time" && !!content.blink || colored && parts.every((part) => (0, import_clock.canDraw)(part.text, font)));
  if (drawn) {
    const scale = doubled ? 2 : 1;
    const free = w - drawnParts;
    const draw = (shownParts) => {
      var _a2;
      return (0, import_clock.partCommands)([x, y, w, h], shownParts, {
        x: free <= 0 || align === "start" ? 0 : align === "end" ? free : Math.floor(free / 2),
        top: Math.floor((h - (0, import_fonts.fontMetrics)(font).capHeight * scale) / 2),
        color: (_a2 = resolved.color) != null ? _a2 : "#FFFFFF",
        font,
        scale,
        tight
      });
    };
    elements.push({
      element: { id: content.id, type: "draw", box: [x, y, w, h] },
      commands: draw(parts.map((part) => part.pulse ? { ...part, color: null } : part))
    });
    if (parts.some((part) => part.pulse)) {
      elements.push({
        element: { id: `${content.id}-p`, type: "draw", box: [x, y, w, h] },
        commands: draw(parts.map((part) => part.pulse ? part : { ...part, color: null })),
        pulse: clock.once ? "loop" : clock.now.getSeconds() % 2 ? "down" : "up"
      });
    }
  } else if (shown.trim()) {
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
      text: shown,
      ...colored && !doubled ? { pieces: parts.map((part) => {
        var _a2, _b2;
        return { text: part.text, color: (_b2 = (_a2 = part.color) != null ? _a2 : resolved.color) != null ? _b2 : "#FFFFFF" };
      }) } : {}
    });
  }
  return {
    elements,
    scrollMs: scrolls ? SCROLL_HOLD_MS + Math.ceil((width + SCROLL_GAP) / pixelsPerSecond(speed) * 1e3) : 0,
    text: shown,
    ...drawn && drawnParts > w ? { problem: "cut" } : {}
  };
}
function contentDuration(area, scrollMs) {
  const interval = area.interval * 1e3;
  return scrollMs > 0 ? Math.ceil(interval / scrollMs) * scrollMs : interval;
}
function isEmptyInput(content, ctx) {
  if (content.source === "timer") {
    return !ctx.timer;
  }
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
    var _a, _b, _c;
    const e = r.element;
    if (e.type !== "text" || !r.text) {
      return r;
    }
    const full = e.box[0] <= ICON_WIDTH + ICON_GAP && e.box[0] + e.box[2] === width;
    if (e.scroll === "always" && full && !scrolling) {
      scrolling = true;
      return { ...r, element: { ...e, font: "small" } };
    }
    if (e.font === MEDIUM_FONT && (0, import_fonts.textWidth)(r.text, MEDIUM_FONT) <= e.box[2] && (0, import_clock.canDraw)(r.text, MEDIUM_FONT)) {
      const free = e.box[2] - (0, import_clock.drawnWidth)(r.text, MEDIUM_FONT);
      return {
        element: { id: e.id, type: "draw", box: e.box },
        commands: (0, import_clock.partCommands)(e.box, (_a = r.pieces) != null ? _a : [{ text: r.text }], {
          x: e.align === "end" ? free : e.align === "center" ? Math.floor(free / 2) : 0,
          top: Math.floor((e.box[3] - (0, import_fonts.fontMetrics)(MEDIUM_FONT).capHeight) / 2),
          color: (_b = r.color) != null ? _b : "#FFFFFF",
          font: MEDIUM_FONT
        })
      };
    }
    const text2 = shorten(r.text, e.box[2]);
    if (text2 !== r.text.trimEnd()) {
      warnings.push(`"${r.text}" is too long for its area and is cut off`);
    }
    if (r.pieces && (0, import_clock.canDraw)(text2, "small")) {
      const free = e.box[2] - (0, import_clock.drawnWidth)(text2);
      return {
        element: { id: e.id, type: "draw", box: e.box },
        commands: (0, import_clock.partCommands)(e.box, (0, import_render.cutPieces)(r.pieces, text2.length), {
          x: e.align === "end" ? free : e.align === "center" ? Math.floor(free / 2) : 0,
          top: Math.floor((e.box[3] - (0, import_fonts.fontMetrics)("small").capHeight) / 2),
          color: (_c = r.color) != null ? _c : "#FFFFFF"
        })
      };
    }
    return { ...r, text: text2, pieces: void 0, element: { ...e, font: "small", scroll: "never" } };
  });
  return { elements: result, warnings };
}
function resolvePage(areas, states, options) {
  var _a;
  const { size, regions, ctx, now, lang } = options;
  const clock = { now: new Date(now), lang, once: options.once };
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
    if (!filled.length && contents[0].source === "timer") {
      state.text = void 0;
      state.changed = void 0;
      continue;
    }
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
    const current = contents[state.index];
    const old = outdatedAt(current, current.oid ? ctx.state(current.oid) : void 0);
    if (old !== void 0 && old > now) {
      later(old);
    }
    if (ticks(current)) {
      later((Math.floor(now / 1e3) + 1) * 1e3);
    }
    if (resolved.problem) {
      page.warnings.push(
        resolved.problem === "small" ? `area "${area.id}" is too small for its content` : `"${resolved.text}" is too long for its area and is cut off`
      );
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
  contentDuration,
  contentElement,
  isClockKind,
  isClockSource,
  isOutdated,
  normalizeAreas,
  pixelsPerSecond,
  resolveArea,
  resolvePage,
  ticks,
  usesClock,
  usesTimer,
  visibleAreas
});
//# sourceMappingURL=areas.js.map
