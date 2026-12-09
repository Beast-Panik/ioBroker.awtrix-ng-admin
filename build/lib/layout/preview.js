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
var preview_exports = {};
__export(preview_exports, {
  PREVIEW_NOTIFICATION: () => PREVIEW_NOTIFICATION,
  SAMPLE_APP_VALUES: () => SAMPLE_APP_VALUES,
  previewLayout: () => previewLayout
});
module.exports = __toCommonJS(preview_exports);
var import_abstract = require("../app-type/abstract");
var import_bindings = require("./bindings");
var import_model = require("./model");
var import_render = require("./render");
var import_resolve = require("./resolve");
const PREVIEW_NOTIFICATION = "layout-preview";
const SAMPLE_APP_VALUES = {
  text: "21.5\xB0C",
  value: 50,
  unit: "\xB0C",
  chart: [3, 5, 4, 8, 6, 9, 7, 10, 6, 4, 5, 8, 7, 9, 11, 10]
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function previewLayout(device, rawLayout, options) {
  var _a, _b;
  const client = device.getConnectedClient();
  if (!client) {
    throw new Error("API is not connected (device offline ?)");
  }
  const display = device.getDisplayInfo();
  if (!display) {
    throw new Error("size of the display is unknown");
  }
  let layout = (0, import_model.normalizeLayout)(rawLayout);
  if (options.variant) {
    const size = (0, import_model.parseSizeKey)(options.variant);
    const variant = layout.variants[options.variant];
    if (!size || !variant) {
      throw new Error(`the layout has no variant ${options.variant}`);
    }
    if (size.width > display.width || size.height > display.height) {
      throw new Error(
        `the variant ${options.variant} does not fit on the display (${display.width}x${display.height})`
      );
    }
    layout = { version: layout.version, variants: { [options.variant]: variant } };
  }
  const picked = (0, import_render.pickVariant)(layout, display);
  if (!picked) {
    throw new Error(`No layout for ${display.width}x${display.height} pixels (or smaller)`);
  }
  const binding = new import_bindings.LayoutBinding(device, layout);
  await binding.init(false);
  await binding.refreshHistory((0, import_bindings.historyCharts)(picked.variant.elements), true);
  const appValues = { ...SAMPLE_APP_VALUES };
  if (options.app) {
    const appNameC = import_abstract.AppType.cleanAppName(options.app, device.FORBIDDEN_CHARS);
    for (const element of picked.variant.elements) {
      if ("source" in element && element.source === "input") {
        const state = await device.getForeignStateAsync(
          `${device.adapter.namespace}.apps.${appNameC}.layout.${element.id}`
        );
        binding.inputs.set(element.id, (_a = state == null ? void 0 : state.val) != null ? _a : void 0);
      }
    }
    const values = (_b = device.findUserApp(options.app)) == null ? void 0 : _b.currentAppValues();
    for (const [key, value] of Object.entries(values != null ? values : {})) {
      if (value !== void 0) {
        appValues[key] = value;
      }
    }
  }
  const ctx = binding.context(appValues, (value, decimals) => (0, import_bindings.formatNumber)(device, value, decimals));
  const resolved = picked.variant.elements.map((element) => (0, import_resolve.resolveElement)(element, ctx));
  const { payload, warnings } = (0, import_render.renderLayout)(picked, resolved, display);
  const notification = {
    ...payload,
    name: PREVIEW_NOTIFICATION,
    hold: true,
    stack: false,
    wakeup: true
  };
  await client.notifications.send(notification);
  try {
    await sleep(900);
    const screen = await client.display.getScreen();
    return {
      width: screen.width,
      height: screen.height,
      pixels: Array.from(screen.pixels),
      variant: picked.key,
      offset: [picked.dx, picked.dy],
      warnings: [...binding.errors(), ...warnings],
      payload: notification
    };
  } finally {
    await client.notifications.dismissByName(PREVIEW_NOTIFICATION).catch(() => void 0);
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  PREVIEW_NOTIFICATION,
  SAMPLE_APP_VALUES,
  previewLayout
});
//# sourceMappingURL=preview.js.map
