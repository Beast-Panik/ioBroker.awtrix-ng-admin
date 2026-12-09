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
var render_exports = {};
__export(render_exports, {
  chartCommands: () => chartCommands,
  chartRange: () => chartRange,
  pickVariant: () => pickVariant,
  progressCommands: () => progressCommands,
  renderClassic: () => renderClassic,
  renderLayout: () => renderLayout,
  renderRegions: () => renderRegions,
  textCommands: () => textCommands
});
module.exports = __toCommonJS(render_exports);
var import_model = require("./model");
var import_fonts = require("./fonts");
function pickVariant(layout, display) {
  const exact = layout.variants[(0, import_model.sizeKey)(display.width, display.height)];
  if (exact) {
    return { key: (0, import_model.sizeKey)(display.width, display.height), variant: exact, dx: 0, dy: 0 };
  }
  let best;
  for (const key of Object.keys(layout.variants)) {
    const size = (0, import_model.parseSizeKey)(key);
    if (!size || size.width > display.width || size.height > display.height) {
      continue;
    }
    if (!best || size.width * size.height > best.width * best.height) {
      best = { key, ...size };
    }
  }
  if (!best) {
    return void 0;
  }
  return {
    key: best.key,
    variant: layout.variants[best.key],
    dx: Math.floor((display.width - best.width) / 2),
    dy: Math.floor((display.height - best.height) / 2)
  };
}
const MAX_TEXT_LENGTH = 400;
function applyCase(text, textCase, uppercase) {
  const upper = textCase === "upper" || (textCase != null ? textCase : "inherit") === "inherit" && uppercase;
  return upper ? text.toUpperCase() : text;
}
function moved(box, dx, dy) {
  return [box[0] + dx, box[1] + dy, box[2], box[3]];
}
function chartRange(values, height, type, fixed) {
  if (fixed && fixed.min !== void 0 && fixed.max !== void 0 && fixed.min < fixed.max) {
    return { min: fixed.min, max: fixed.max };
  }
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  if (type === "bar") {
    min -= (max - min) / Math.max(height, 1);
  }
  return { min: Math.floor(min), max: Math.ceil(max) };
}
function chartValues(values, width, type, count) {
  const limit = Math.min(count != null ? count : type === "bar" ? Math.ceil(width / 2) : width, width, 128);
  return values.slice(-limit).map((v) => Math.round(v));
}
function renderRegions(picked, resolved, display) {
  var _a, _b, _c, _d, _e, _f;
  const warnings = [];
  const regions = [];
  for (const r of resolved) {
    const e = r.element;
    const box = moved(e.box, picked.dx, picked.dy);
    switch (e.type) {
      case "text": {
        const text = ((_a = r.text) != null ? _a : "").slice(0, MAX_TEXT_LENGTH);
        if (!text.trim()) {
          break;
        }
        const region = {
          id: e.id,
          box,
          text,
          color: r.color,
          align: (_b = e.align) != null ? _b : "start",
          valign: (_c = e.valign) != null ? _c : "center",
          textCase: (_d = e.textCase) != null ? _d : "inherit"
        };
        if (e.font) {
          if (display.fonts.length && !display.fonts.includes(e.font)) {
            warnings.push(`text "${e.id}": font "${e.font}" is not available - using the default font`);
          } else {
            region.font = e.font;
          }
        }
        if (e.scroll === "never") {
          region.scroll = "static";
        } else if (e.scroll === "always") {
          region.scroll = { mode: "loop", whenFits: "scroll" };
        }
        regions.push(region);
        break;
      }
      case "icon":
        if (r.icon) {
          regions.push({ id: e.id, box, icon: r.icon });
        }
        break;
      case "progress":
        if (r.percent !== void 0) {
          const region = {
            id: e.id,
            box,
            progress: Math.round(r.percent),
            color: r.color
          };
          if (e.trackColor) {
            region.trackColor = e.trackColor;
          }
          regions.push(region);
        }
        break;
      case "chart": {
        if (!((_e = r.values) == null ? void 0 : _e.length)) {
          break;
        }
        const values = chartValues(r.values, box[2], e.chartType, e.count);
        const range = chartRange(values, box[3], e.chartType, e);
        regions.push({
          id: e.id,
          box,
          color: r.color,
          chart: { values, type: e.chartType, min: range.min, max: range.max }
        });
        break;
      }
      case "rect":
      case "line": {
        const [, , w, h] = box;
        const draw = e.type === "rect" ? [[e.fill ? "rectFill" : "rect", 0, 0, w, h, (_f = r.color) != null ? _f : "#FFFFFF"]] : [e.flip ? ["line", w - 1, 0, 0, h - 1, r.color] : ["line", 0, 0, w - 1, h - 1, r.color]];
        regions.push({ id: e.id, box, draw });
        break;
      }
    }
  }
  const layout = { version: 1, regions };
  if (picked.variant.effect) {
    layout.effect = picked.variant.effect;
  } else if (picked.variant.background) {
    layout.backgroundColor = picked.variant.background;
  }
  if (picked.variant.overlay) {
    layout.overlay = picked.variant.overlay;
  }
  if (!regions.length) {
    regions.push({ id: "_empty", box: [0, 0, 1, 1], draw: [] });
  }
  return { payload: { layout }, warnings };
}
const MAX_PLACED_ICONS = 4;
function progressCommands(box, percent, color, trackColor) {
  const [x, y, w, h] = box;
  const commands = [["rectFill", x, y, w, h, trackColor]];
  if (h > w) {
    const filled = Math.round(h * percent / 100);
    if (filled > 0) {
      commands.push(["rectFill", x, y + h - filled, w, filled, color]);
    }
  } else {
    const filled = Math.round(w * percent / 100);
    if (filled > 0) {
      commands.push(["rectFill", x, y, filled, h, color]);
    }
  }
  return commands;
}
function chartCommands(box, values, type, color, fixed, count) {
  const [x, y, w, h] = box;
  const data = chartValues(values, w, type, count);
  if (!data.length) {
    return [];
  }
  const { min, max } = chartRange(data, h, type, fixed);
  const scale = (v) => Math.round((Math.min(Math.max(v, min), max) - min) / (max - min) * (h - 1));
  const commands = [];
  if (type === "bar") {
    const slot = Math.max(Math.floor(w / data.length), 1);
    const barWidth = slot > 1 ? slot - 1 : 1;
    data.forEach((v, i) => {
      const barHeight = scale(v) + 1;
      commands.push(["rectFill", x + i * slot, y + h - barHeight, barWidth, barHeight, color]);
    });
  } else if (data.length === 1) {
    commands.push(["pixel", x, y + h - 1 - scale(data[0]), color]);
  } else {
    let prev;
    data.forEach((v, i) => {
      const point = [x + Math.round(i * (w - 1) / (data.length - 1)), y + h - 1 - scale(v)];
      if (prev) {
        commands.push(["line", prev[0], prev[1], point[0], point[1], color]);
      }
      prev = point;
    });
  }
  return commands;
}
function textCommands(box, text, color, font, align, valign) {
  const [x, y, w, h] = box;
  const metrics = (0, import_fonts.fontMetrics)(font);
  const width = (0, import_fonts.textWidth)(text, font);
  let left = x;
  if (align === "center") {
    left = x + Math.floor((w - width) / 2);
  } else if (align === "end") {
    left = x + w - width;
  }
  let top = y;
  if (valign === "center") {
    top = y + Math.floor((h - metrics.capHeight) / 2);
  } else if (valign === "end") {
    top = y + h - metrics.capHeight;
  }
  return { commands: [["text", Math.max(left, x), top + metrics.above, text, color]], width };
}
function renderClassic(picked, resolved, display) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m;
  const warnings = [];
  const payload = { text: "" };
  const draw = [];
  const icons = [];
  let font = picked.variant.font || "small";
  if (display.fonts.length && !display.fonts.includes(font)) {
    warnings.push(`font "${font}" is not available - using the default font`);
    font = "small";
  }
  if (font !== "small") {
    payload.font = font;
  }
  const mainText = resolved.find((r) => {
    var _a2;
    return r.element.type === "text" && r.element.scroll === "always" && ((_a2 = r.text) == null ? void 0 : _a2.trim());
  });
  let mainIconUsed = false;
  for (const r of resolved) {
    const e = r.element;
    const box = moved(e.box, picked.dx, picked.dy);
    switch (e.type) {
      case "text": {
        if (r === mainText) {
          payload.text = ((_a = r.text) != null ? _a : "").slice(0, MAX_TEXT_LENGTH);
          payload.textColor = r.color;
          payload.textCase = (_b = e.textCase) != null ? _b : "inherit";
          break;
        }
        const text = applyCase(((_c = r.text) != null ? _c : "").slice(0, MAX_TEXT_LENGTH), e.textCase, display.uppercase);
        if (!text.trim()) {
          break;
        }
        if (e.scroll === "always") {
          warnings.push(`text "${e.id}": just one scrolling text is possible - shown still`);
        }
        const { commands, width } = textCommands(
          box,
          text,
          (_d = r.color) != null ? _d : "#FFFFFF",
          font,
          (_e = e.align) != null ? _e : "start",
          (_f = e.valign) != null ? _f : "center"
        );
        if (width > box[2]) {
          warnings.push(`text "${e.id}" is wider than its box (${width} > ${box[2]} pixels)`);
        }
        draw.push(...commands);
        break;
      }
      case "icon":
        if (!r.icon) {
          break;
        }
        if (mainText && !mainIconUsed && box[0] === 0) {
          payload.icon = r.icon;
          mainIconUsed = true;
        } else if (icons.length < MAX_PLACED_ICONS) {
          icons.push({ icon: r.icon, x: box[0], y: box[1] });
        } else {
          warnings.push(`icon "${e.id}": at most ${MAX_PLACED_ICONS} placed icons are possible`);
        }
        break;
      case "progress":
        if (r.percent !== void 0) {
          draw.push(...progressCommands(box, r.percent, (_g = r.color) != null ? _g : "#00FF00", (_h = e.trackColor) != null ? _h : "#202020"));
        }
        break;
      case "chart":
        if ((_i = r.values) == null ? void 0 : _i.length) {
          draw.push(...chartCommands(box, r.values, e.chartType, (_j = r.color) != null ? _j : "#FF0000", e, e.count));
        }
        break;
      case "rect": {
        const [x, y, w, h] = box;
        draw.push([e.fill ? "rectFill" : "rect", x, y, w, h, (_k = r.color) != null ? _k : "#FFFFFF"]);
        break;
      }
      case "line": {
        const [x, y, w, h] = box;
        draw.push(
          e.flip ? ["line", x + w - 1, y, x, y + h - 1, (_l = r.color) != null ? _l : "#FFFFFF"] : ["line", x, y, x + w - 1, y + h - 1, (_m = r.color) != null ? _m : "#FFFFFF"]
        );
        break;
      }
    }
  }
  if (draw.length) {
    payload.draw = draw;
  }
  if (icons.length) {
    payload.icons = icons;
  }
  if (picked.variant.effect) {
    payload.effect = picked.variant.effect;
  } else if (picked.variant.background) {
    payload.backgroundColor = picked.variant.background;
  }
  if (picked.variant.overlay) {
    payload.overlay = picked.variant.overlay;
  }
  if (mainText) {
    payload.scroll = { mode: "loop", whenFits: "scroll" };
  }
  return { payload, warnings };
}
function renderLayout(picked, resolved, display) {
  return display.layouts ? renderRegions(picked, resolved, display) : renderClassic(picked, resolved, display);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  chartCommands,
  chartRange,
  pickVariant,
  progressCommands,
  renderClassic,
  renderLayout,
  renderRegions,
  textCommands
});
//# sourceMappingURL=render.js.map
