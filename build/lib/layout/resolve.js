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
var resolve_exports = {};
__export(resolve_exports, {
  MISSING_VALUE: () => MISSING_VALUE,
  formatValue: () => formatValue,
  matchThreshold: () => matchThreshold,
  parseChartValues: () => parseChartValues,
  resolveElement: () => resolveElement,
  resolveText: () => resolveText
});
module.exports = __toCommonJS(resolve_exports);
const MISSING_VALUE = "-";
const DEFAULT_COLOR = "#FFFFFF";
function toNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : void 0;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value.trim().replace(",", "."));
    return Number.isFinite(n) ? n : void 0;
  }
  return void 0;
}
function formatValue(value, decimals, ctx) {
  if (value === null || value === void 0) {
    return MISSING_VALUE;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? ctx.formatNumber(value, decimals) : MISSING_VALUE;
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  if (typeof value === "string") {
    return value;
  }
  return typeof value === "boolean" || typeof value === "bigint" ? String(value) : MISSING_VALUE;
}
function matchThreshold(thresholds, value) {
  if (!thresholds || value === void 0) {
    return void 0;
  }
  if (thresholds.below && value < thresholds.below.value) {
    return thresholds.below;
  }
  if (thresholds.above && value > thresholds.above.value) {
    return thresholds.above;
  }
  return void 0;
}
function resolveText(element, ctx) {
  var _a, _b, _c, _d, _e, _f;
  const values = [];
  if (element.source === "app") {
    const app = (_a = ctx.app) != null ? _a : {};
    values.push({ text: (_b = app.text) != null ? _b : MISSING_VALUE, unit: (_c = app.unit) != null ? _c : "", raw: app.value });
  } else if (element.source === "input") {
    const raw = ctx.input(element.id);
    values.push({ text: formatValue(raw, element.decimals, ctx), unit: "", raw });
  }
  for (const oid of (_d = element.oids) != null ? _d : []) {
    const info = ctx.state(oid);
    values.push({
      text: formatValue(info == null ? void 0 : info.val, element.decimals, ctx),
      unit: (_e = info == null ? void 0 : info.unit) != null ? _e : "",
      raw: info == null ? void 0 : info.val
    });
  }
  let text = (_f = element.text) != null ? _f : "";
  if (!text.trim() && (element.source === "app" || element.source === "input")) {
    text = "%s";
  }
  const first = values[0];
  text = text.replace(/\{(u?)(\d)\}/g, (match, unit, index) => {
    const value = values[Number(index) - 1];
    if (!value) {
      return match;
    }
    return unit ? value.unit : value.text;
  }).replace(/%s/g, first ? first.text : MISSING_VALUE).replace(/%u/g, first ? first.unit : "");
  return { text, value: first ? toNumber(first.raw) : void 0 };
}
function parseChartValues(value) {
  let data = value;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return void 0;
    }
  }
  if (!Array.isArray(data)) {
    return void 0;
  }
  const result = data.map((v) => toNumber(v && typeof v === "object" ? v.val : v)).filter((v) => v !== void 0);
  return result.length ? result : void 0;
}
function resolveElement(element, ctx) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r, _s, _t;
  const resolved = { element };
  const baseColor = (_a = element.color) != null ? _a : DEFAULT_COLOR;
  switch (element.type) {
    case "text": {
      const { text, value } = resolveText(element, ctx);
      resolved.text = text;
      const appColor = element.source === "app" && !element.color ? (_b = ctx.app) == null ? void 0 : _b.color : void 0;
      resolved.color = (_e = (_d = (_c = matchThreshold(element.thresholds, value)) == null ? void 0 : _c.color) != null ? _d : appColor) != null ? _e : baseColor;
      break;
    }
    case "icon": {
      let icon = element.icon;
      let value;
      if (element.source === "state" && element.oid) {
        icon = (_f = ctx.state(element.oid)) == null ? void 0 : _f.val;
      } else if (element.source === "app") {
        icon = (_g = ctx.app) == null ? void 0 : _g.icon;
        value = (_h = ctx.app) == null ? void 0 : _h.value;
      } else if (element.source === "input") {
        icon = ctx.input(element.id);
      } else if (element.oid) {
        value = toNumber((_i = ctx.state(element.oid)) == null ? void 0 : _i.val);
      }
      const rule = matchThreshold(element.thresholds, value);
      const id = (_j = rule == null ? void 0 : rule.icon) != null ? _j : typeof icon === "string" ? icon.trim() : typeof icon === "number" ? String(icon) : "";
      resolved.icon = id;
      break;
    }
    case "progress": {
      let value;
      if (element.source === "state" && element.oid) {
        value = toNumber((_k = ctx.state(element.oid)) == null ? void 0 : _k.val);
      } else if (element.source === "app") {
        value = (_l = ctx.app) == null ? void 0 : _l.value;
      } else if (element.source === "input") {
        value = toNumber(ctx.input(element.id));
      } else {
        value = element.value;
      }
      const min = (_m = element.min) != null ? _m : 0;
      const max = (_n = element.max) != null ? _n : 100;
      if (value !== void 0) {
        resolved.percent = Math.min(Math.max((value - min) / (max - min) * 100, 0), 100);
      }
      resolved.color = (_q = (_p = (_o = matchThreshold(element.thresholds, value)) == null ? void 0 : _o.color) != null ? _p : element.color) != null ? _q : "#00FF00";
      break;
    }
    case "chart": {
      if (element.source === "history") {
        resolved.values = ctx.history(element.id);
      } else if (element.source === "state" && element.oid) {
        resolved.values = parseChartValues((_r = ctx.state(element.oid)) == null ? void 0 : _r.val);
      } else if (element.source === "app") {
        resolved.values = (_s = ctx.app) == null ? void 0 : _s.chart;
      } else if (element.source === "input") {
        resolved.values = parseChartValues(ctx.input(element.id));
      }
      resolved.color = (_t = element.color) != null ? _t : "#FF0000";
      break;
    }
    default:
      resolved.color = baseColor;
  }
  return resolved;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  MISSING_VALUE,
  formatValue,
  matchThreshold,
  parseChartValues,
  resolveElement,
  resolveText
});
//# sourceMappingURL=resolve.js.map
