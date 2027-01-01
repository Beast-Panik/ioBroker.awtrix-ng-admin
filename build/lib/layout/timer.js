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
var timer_exports = {};
__export(timer_exports, {
  TIMER_TURN_MS: () => TIMER_TURN_MS,
  formatLeft: () => formatLeft,
  nextTimerChange: () => nextTimerChange,
  normalizeTimerOptions: () => normalizeTimerOptions,
  parseTimers: () => parseTimers,
  pickTimer: () => pickTimer,
  sampleTimer: () => sampleTimer,
  secondsLeft: () => secondsLeft,
  selectTimers: () => selectTimers
});
module.exports = __toCommonJS(timer_exports);
const TIMER_TURN_MS = 5e3;
function normalizeTimerOptions(raw) {
  const t = raw && typeof raw === "object" ? raw : {};
  const isColor = (value) => typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value);
  const seconds = typeof t.endSeconds === "number" && Number.isFinite(t.endSeconds) ? t.endSeconds : void 0;
  return {
    ...t.always === true ? { always: true } : {},
    ...t.hold === true ? { hold: true } : {},
    ...t.end === "sound" || t.end === "none" ? { end: t.end } : {},
    ...t.nextOnly === true ? { nextOnly: true } : {},
    ...Array.isArray(t.devices) ? { devices: t.devices.filter((d) => typeof d === "string") } : {},
    ...t.style === "frame" || t.style === "rainbow" || t.style === "none" ? { style: t.style } : {},
    ...isColor(t.color) ? { color: t.color } : {},
    ...isColor(t.endColor) ? { endColor: t.endColor } : {},
    ...seconds !== void 0 ? { endSeconds: Math.min(Math.max(Math.round(seconds), 0), 86400) } : {}
  };
}
function parseTimers(value, device, deviceName, now = Date.now()) {
  let list = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      return [];
    }
  }
  const result = [];
  for (const entry of Array.isArray(list) ? list : []) {
    const t = entry != null ? entry : {};
    const end = Number(t.triggerTime);
    if (typeof t.id !== "string" || !t.id || !Number.isFinite(end) || end <= 0) {
      continue;
    }
    const duration = Number(t.durationMillis);
    const label = typeof t.label === "string" ? t.label.trim().slice(0, 60) : "";
    result.push({
      id: t.id,
      end,
      duration: duration > 0 ? duration : Math.max(end - now, 1e3),
      device,
      ...label ? { label } : {},
      ...deviceName ? { deviceName } : {}
    });
  }
  return result;
}
function selectTimers(timers, options, now) {
  const seen = /* @__PURE__ */ new Set();
  return timers.filter((t) => t.end > now && (!options.devices || options.devices.includes(t.device))).sort((a, b) => a.end - b.end || a.id.localeCompare(b.id)).filter((t) => !seen.has(t.id) && !!seen.add(t.id));
}
function pickTimer(timers, options, now) {
  return timers[options.nextOnly || !timers.length ? 0 : Math.floor(now / TIMER_TURN_MS) % timers.length];
}
function nextTimerChange(timers, options, now) {
  if (!timers.length) {
    return void 0;
  }
  return Math.min(
    timers[0].end,
    ...timers.length > 1 && !options.nextOnly ? [(Math.floor(now / TIMER_TURN_MS) + 1) * TIMER_TURN_MS] : [],
    // the app has a short lifetime on the device
    now + 6e4
  );
}
function secondsLeft(timer, now) {
  return Math.max(Math.round((timer.end - Math.floor(now / 1e3) * 1e3) / 1e3), 0);
}
function formatLeft(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
function sampleTimer(now) {
  const duration = 15 * 6e4;
  return { id: "sample", end: now + duration - 146e3 - now % 6e5, duration, label: "Pizza", device: "" };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  TIMER_TURN_MS,
  formatLeft,
  nextTimerChange,
  normalizeTimerOptions,
  parseTimers,
  pickTimer,
  sampleTimer,
  secondsLeft,
  selectTimers
});
//# sourceMappingURL=timer.js.map
