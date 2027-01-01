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
var page_exports = {};
__export(page_exports, {
  AreaPage: () => AreaPage
});
module.exports = __toCommonJS(page_exports);
var import_areas = require("./areas");
var import_bindings = require("./bindings");
var import_model = require("./model");
var import_render = require("./render");
var import_timer = require("./timer");
var import_timer_style = require("./timer-style");
class AreaPage {
  device;
  areas;
  background;
  binding;
  states = /* @__PURE__ */ new Map();
  /** settings of the timer (undefined: the app has no timer) */
  timer;
  constructor(device, areas, background, timer) {
    this.device = device;
    this.areas = areas;
    this.timer = (0, import_areas.usesTimer)(areas) ? (0, import_timer.normalizeTimerOptions)(timer) : void 0;
    this.background = background && /^#[0-9A-Fa-f]{6}$/.test(background) ? background : void 0;
    const elements = areas.flatMap((area) => {
      const widths = Object.values(area.places).map((place) => place.box[2]);
      const box = [0, 0, Math.max(1, ...widths), 1];
      return area.contents.map((content) => (0, import_areas.contentElement)(content, box));
    });
    this.binding = new import_bindings.LayoutBinding(device, { version: import_model.LAYOUT_VERSION, variants: { all: { elements } } });
  }
  /** Ids of the contents written by scripts */
  inputIds() {
    return this.areas.flatMap((a) => a.contents.filter((c) => c.source === "input").map((c) => c.id));
  }
  /**
   * New value of a state
   *
   * @param id - state id
   * @param state - new state
   * @returns the page has to be transferred again (other value, or the first one after an outdated value)
   */
  stateChanged(id, state) {
    const now = Date.now();
    const outdated = () => this.areas.some((a) => a.contents.some((c) => c.oid === id && (0, import_areas.isOutdated)(c, this.binding.getState(id), now)));
    const before = outdated();
    return this.binding.stateChanged(id, state) || before !== outdated();
  }
  /**
   * Payload with the current contents and values
   *
   * @param now - current time
   * @param sample - show a sample timer if no timer is running (preview)
   * @param once - the page is not transferred again (preview, notification)
   */
  async render(now = Date.now(), sample = false, once = sample) {
    var _a, _b;
    const display = this.device.getDisplayInfo();
    if (!display) {
      return { error: "size of the display is unknown", warnings: [], usesHistory: false };
    }
    let timers;
    if (this.timer) {
      timers = (0, import_timer.selectTimers)(this.device.adapter.alexaTimers.list(), this.timer, now);
      if (!timers.length && sample) {
        timers = [(0, import_timer.sampleTimer)(now)];
      }
      if (!timers.length && !this.timer.always) {
        return { error: "no timer is running", idle: true, warnings: [], usesHistory: false, timers };
      }
    }
    const layout = { version: import_model.LAYOUT_VERSION, variants: {} };
    for (const size of new Set(this.areas.flatMap((area) => Object.keys(area.places)))) {
      if ((0, import_areas.visibleAreas)(this.areas, size).length) {
        layout.variants[size] = { elements: [], ...this.background ? { background: this.background } : {} };
      }
    }
    const picked = (0, import_render.pickVariant)(layout, display);
    if (!picked) {
      return {
        error: `The app has no content for ${display.width}x${display.height} pixels`,
        warnings: [],
        usesHistory: false
      };
    }
    const charts = (0, import_bindings.historyCharts)(this.binding.layout.variants.all.elements);
    await this.binding.refreshHistory(charts);
    const timer = timers && this.timer && (0, import_timer.pickTimer)(timers, this.timer, now);
    const page = (0, import_areas.resolvePage)(this.areas, this.states, {
      size: picked.key,
      regions: display.layouts,
      ctx: {
        ...this.binding.context(void 0, (value, decimals) => (0, import_bindings.formatNumber)(this.device, value, decimals)),
        timer
      },
      now,
      lang: (_a = this.device.adapter.language) != null ? _a : "en",
      once
    });
    let nextChange = timers && this.timer && (0, import_timer.nextTimerChange)(timers, this.timer, now);
    if (timer && this.timer) {
      const size = (0, import_model.parseSizeKey)(picked.key);
      let options = this.timer;
      if (options.style === "rainbow" && display.layouts && !await this.device.ensureRainbow(size)) {
        options = { ...options, style: "frame" };
        page.warnings.push("the rainbow could not be stored on the device");
      }
      const behind = (0, import_timer_style.timerElements)(timer, options, { ...size, regions: display.layouts }, now, this.background);
      if (behind.length) {
        page.elements.unshift(...behind);
        nextChange = Math.min(nextChange != null ? nextChange : Infinity, (Math.floor(now / 1e3) + 1) * 1e3);
      }
    }
    const { payload, warnings } = (0, import_render.renderLayout)(picked, page.elements, display);
    return {
      payload: page.wait ? { ...payload, repeat: 1 } : payload,
      warnings: [...this.binding.errors(), ...page.warnings, ...warnings],
      next: nextChange === void 0 ? page.next : Math.min((_b = page.next) != null ? _b : nextChange, nextChange),
      usesHistory: charts.length > 0,
      timers
    };
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AreaPage
});
//# sourceMappingURL=page.js.map
