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
var bindings_exports = {};
__export(bindings_exports, {
  LayoutBinding: () => LayoutBinding,
  checkHistorySource: () => checkHistorySource,
  elementStateIds: () => elementStateIds,
  formatNumber: () => formatNumber,
  historyCharts: () => historyCharts,
  readHistory: () => readHistory
});
module.exports = __toCommonJS(bindings_exports);
function formatNumber(device, value, decimals) {
  var _a;
  let count = decimals;
  if (count === void 0) {
    const fraction = (_a = String(value).split(".")[1]) != null ? _a : "";
    count = /^\d+$/.test(fraction) ? Math.min(fraction.length, 3) : 0;
  }
  const numFormat = device.config.numberFormat;
  if (numFormat === ".," || numFormat === ",.") {
    return device.formatValue(value, count, numFormat);
  }
  if (numFormat === ".") {
    return value.toFixed(count);
  }
  if (numFormat === ",") {
    return value.toFixed(count).replace(".", ",");
  }
  return device.formatValue(value, count);
}
async function readHistory(device, query) {
  var _a;
  const options = {
    start: 1,
    end: Date.now(),
    limit: query.limit,
    returnNewestEntries: true,
    ignoreNull: 0,
    removeBorderValues: true,
    ack: true
  };
  if (query.mode === "aggregate") {
    options.aggregate = (_a = query.aggregation) != null ? _a : "average";
    options.step = query.step ? query.step * 1e3 : 36e5;
  } else {
    options.aggregate = "none";
  }
  const answer = await device.sendToAsync(
    query.instance,
    "getHistory",
    { id: query.oid, options },
    { timeout: 3e4 }
  );
  const result = answer == null ? void 0 : answer.result;
  return (Array.isArray(result) ? result : []).filter((state) => typeof (state == null ? void 0 : state.val) === "number" && state.ack).map((state) => state.val).slice(query.limit * -1);
}
async function checkHistorySource(device, instance, oid) {
  var _a, _b, _c;
  if (!instance || !oid) {
    return "no history instance or state selected";
  }
  const instanceObj = await device.getForeignObjectAsync(`system.adapter.${instance}`);
  if (!((_a = instanceObj == null ? void 0 : instanceObj.common) == null ? void 0 : _a.getHistory)) {
    return `${instance} is no history instance`;
  }
  const alive = await device.getForeignStateAsync(`system.adapter.${instance}.alive`);
  if (!(alive == null ? void 0 : alive.val)) {
    return `${instance} is not running`;
  }
  const obj = await device.getForeignObjectAsync(oid);
  if (!obj || !Object.prototype.hasOwnProperty.call((_c = (_b = obj.common) == null ? void 0 : _b.custom) != null ? _c : {}, instance)) {
    return `${oid} is not logged by ${instance}`;
  }
  return null;
}
function elementStateIds(element) {
  var _a;
  switch (element.type) {
    case "text":
      return element.source === "state" ? (_a = element.oids) != null ? _a : [] : [];
    case "icon":
    case "progress":
      return element.oid && element.source !== "app" && element.source !== "input" ? [element.oid] : [];
    case "chart":
      return element.source === "state" && element.oid ? [element.oid] : [];
    default:
      return [];
  }
}
function historyCharts(elements) {
  return elements.filter(
    (e) => e.type === "chart" && e.source === "history" && !!e.oid && !!e.historyInstance
  );
}
class LayoutBinding {
  device;
  layout;
  states = /* @__PURE__ */ new Map();
  history = /* @__PURE__ */ new Map();
  historyReadAt = 0;
  /** Problems of the data sources (for lastError) */
  sourceErrors = /* @__PURE__ */ new Map();
  /** values of the input states of an expert app (element id -> value) */
  inputs = /* @__PURE__ */ new Map();
  constructor(device, layout) {
    this.device = device;
    this.layout = layout;
  }
  /** All states of all variants */
  stateIds() {
    const ids = /* @__PURE__ */ new Set();
    for (const variant of Object.values(this.layout.variants)) {
      for (const element of variant.elements) {
        elementStateIds(element).forEach((id) => ids.add(id));
      }
    }
    return [...ids];
  }
  /**
   * Reads the current values and units of the states and subscribes to them
   *
   * @param subscribe - subscribe to changes (false: one-time preview)
   */
  async init(subscribe = true) {
    var _a, _b;
    for (const oid of this.stateIds()) {
      try {
        const obj = await this.device.getForeignObjectAsync(oid);
        if (!obj || obj.type !== "state") {
          this.sourceErrors.set(oid, `state ${oid} does not exist`);
          continue;
        }
        const state = await this.device.getForeignStateAsync(oid);
        this.states.set(oid, { val: (_a = state == null ? void 0 : state.val) != null ? _a : void 0, unit: (_b = obj.common) == null ? void 0 : _b.unit, ts: state == null ? void 0 : state.ts });
        this.sourceErrors.delete(oid);
        if (subscribe) {
          await this.device.subscribeForeignStatesAsync(oid);
          await this.device.subscribeForeignObjectsAsync(oid);
        }
      } catch (error) {
        this.sourceErrors.set(oid, `state ${oid}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  /**
   * Current value of a state
   *
   * @param id - state id
   */
  getState(id) {
    return this.states.get(id);
  }
  /** The state is used by the layout */
  usesState(id) {
    return this.states.has(id) || this.sourceErrors.has(id);
  }
  /**
   * New value of a state (acknowledged or not - like a visualization)
   *
   * @param id - state id
   * @param state - new state
   * @returns the shown value changed
   */
  stateChanged(id, state) {
    var _a;
    const info = this.states.get(id);
    if (!info) {
      return false;
    }
    const val = (_a = state == null ? void 0 : state.val) != null ? _a : void 0;
    info.ts = state == null ? void 0 : state.ts;
    if (info.val === val) {
      return false;
    }
    info.val = val;
    return true;
  }
  /**
   * Changed object of a state (unit)
   *
   * @param id - state id
   * @param obj - new object (null: deleted)
   * @returns the shown unit changed
   */
  objectChanged(id, obj) {
    var _a;
    const info = this.states.get(id);
    if (!info) {
      return false;
    }
    const unit = (_a = obj == null ? void 0 : obj.common) == null ? void 0 : _a.unit;
    if (info.unit === unit) {
      return false;
    }
    info.unit = unit;
    return true;
  }
  /**
   * Reads the history data of the chart elements (at most once per refresh interval)
   *
   * @param charts - chart elements of the shown variant
   * @param force - read even if the data is newer than the interval
   */
  async refreshHistory(charts, force = false) {
    var _a, _b, _c, _d;
    const interval = (this.device.config.historyAppsRefreshInterval || 300) * 1e3;
    if (!charts.length || !force && Date.now() - this.historyReadAt < interval - 5e3) {
      return;
    }
    this.historyReadAt = Date.now();
    for (const chart of charts) {
      const key = `history:${chart.id}`;
      try {
        const problem = await checkHistorySource(this.device, (_a = chart.historyInstance) != null ? _a : "", (_b = chart.oid) != null ? _b : "");
        if (problem) {
          this.sourceErrors.set(key, `chart "${chart.id}": ${problem}`);
          continue;
        }
        const values = await readHistory(this.device, {
          instance: chart.historyInstance,
          oid: chart.oid,
          mode: (_c = chart.mode) != null ? _c : "last",
          aggregation: chart.aggregation,
          step: chart.step,
          limit: Math.min((_d = chart.count) != null ? _d : chart.box[2], 128)
        });
        this.history.set(chart.id, values);
        this.sourceErrors.delete(key);
      } catch (error) {
        this.sourceErrors.set(
          key,
          `chart "${chart.id}": ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  }
  /** Problems of the data sources */
  errors() {
    return [...this.sourceErrors.values()];
  }
  /**
   * Value context for resolveElement()
   *
   * @param app - values of the app type (source app)
   * @param formatNumber - number format of the instance
   */
  context(app, formatNumber2) {
    return {
      state: (oid) => this.states.get(oid),
      input: (id) => this.inputs.get(id),
      history: (id) => this.history.get(id),
      app,
      formatNumber: formatNumber2
    };
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  LayoutBinding,
  checkHistorySource,
  elementStateIds,
  formatNumber,
  historyCharts,
  readHistory
});
//# sourceMappingURL=bindings.js.map
