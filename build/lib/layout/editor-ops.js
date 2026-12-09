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
var editor_ops_exports = {};
__export(editor_ops_exports, {
  addElement: () => addElement,
  editorSizes: () => editorSizes,
  elementIds: () => elementIds,
  moveBox: () => moveBox,
  newElement: () => newElement,
  nextElementId: () => nextElementId,
  removeElement: () => removeElement,
  reorderElement: () => reorderElement,
  resizeBox: () => resizeBox,
  updateElement: () => updateElement,
  withVariant: () => withVariant
});
module.exports = __toCommonJS(editor_ops_exports);
var import_model = require("./model");
function moveBox(box, dx, dy, width, height) {
  const [x, y, w, h] = box;
  const nx = Math.min(Math.max(x + Math.round(dx), 0), Math.max(width - w, 0));
  const ny = Math.min(Math.max(y + Math.round(dy), 0), Math.max(height - h, 0));
  return [nx, ny, w, h];
}
function resizeBox(box, handle, dx, dy, width, height) {
  let [left, top] = box;
  let right = box[0] + box[2];
  let bottom = box[1] + box[3];
  const mx = Math.round(dx);
  const my = Math.round(dy);
  if (handle.includes("w")) {
    left = Math.min(Math.max(left + mx, 0), right - 1);
  }
  if (handle.includes("e")) {
    right = Math.max(Math.min(right + mx, width), left + 1);
  }
  if (handle.includes("n")) {
    top = Math.min(Math.max(top + my, 0), bottom - 1);
  }
  if (handle.includes("s")) {
    bottom = Math.max(Math.min(bottom + my, height), top + 1);
  }
  return [left, top, right - left, bottom - top];
}
function nextElementId(type, existing) {
  const used = new Set(existing);
  for (let n = 1; ; n++) {
    const id = `${type}${n}`;
    if (!used.has(id)) {
      return id;
    }
  }
}
function newElement(type, id, width, height) {
  const row = height >= 16 ? 8 : height;
  switch (type) {
    case "text":
      return {
        id,
        type,
        source: "static",
        text: "Text",
        box: [Math.min(9, width - 1), 0, Math.max(width - 9, 1), row],
        align: "start",
        valign: "center",
        scroll: "auto",
        textCase: "inherit"
      };
    case "icon":
      return { id, type, source: "static", icon: "", box: [0, 0, Math.min(8, width), Math.min(8, height)] };
    case "progress":
      return { id, type, source: "static", value: 50, box: [0, height - 1, width, 1], color: "#00FF00" };
    case "chart":
      return {
        id,
        type,
        source: "history",
        chartType: "bar",
        mode: "last",
        box: [0, height - row, width, row],
        color: "#FF0000"
      };
    case "rect":
      return { id, type, fill: true, box: [0, 0, Math.min(8, width), Math.min(4, height)], color: "#404040" };
    default:
      return { id, type: "line", box: [0, 0, Math.min(8, width), Math.min(8, height)], color: "#FFFFFF" };
  }
}
function elementIds(layout) {
  var _a;
  const ids = /* @__PURE__ */ new Set();
  for (const variant of Object.values((_a = layout == null ? void 0 : layout.variants) != null ? _a : {})) {
    variant.elements.forEach((e) => ids.add(e.id));
  }
  return [...ids];
}
function withVariant(layout, key, variant) {
  var _a;
  const variants = { ...(_a = layout == null ? void 0 : layout.variants) != null ? _a : {} };
  if (variant) {
    variants[key] = variant;
  } else {
    delete variants[key];
  }
  return Object.keys(variants).length ? { version: import_model.LAYOUT_VERSION, variants } : null;
}
function addElement(variant, element) {
  if (variant.elements.length >= import_model.MAX_ELEMENTS) {
    return void 0;
  }
  return { ...variant, elements: [...variant.elements, element] };
}
function updateElement(variant, id, patch) {
  return {
    ...variant,
    elements: variant.elements.map((e) => {
      if (e.id !== id) {
        return e;
      }
      const changed = { ...e, ...patch };
      for (const [key, value] of Object.entries(patch)) {
        if (value === void 0) {
          delete changed[key];
        }
      }
      return changed;
    })
  };
}
function removeElement(variant, id) {
  return { ...variant, elements: variant.elements.filter((e) => e.id !== id) };
}
function reorderElement(variant, id, delta) {
  const index = variant.elements.findIndex((e) => e.id === id);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= variant.elements.length) {
    return variant;
  }
  const elements = [...variant.elements];
  const [element] = elements.splice(index, 1);
  elements.splice(target, 0, element);
  return { ...variant, elements };
}
function editorSizes(sizes, layout) {
  var _a;
  const keys = /* @__PURE__ */ new Set();
  for (const key of [...sizes, ...Object.keys((_a = layout == null ? void 0 : layout.variants) != null ? _a : {})]) {
    if ((0, import_model.parseSizeKey)(key)) {
      keys.add(key);
    }
  }
  const area = (key) => {
    const size = (0, import_model.parseSizeKey)(key);
    return size.width * size.height;
  };
  return [...keys].sort((a, b) => area(a) - area(b) || a.localeCompare(b));
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  addElement,
  editorSizes,
  elementIds,
  moveBox,
  newElement,
  nextElementId,
  removeElement,
  reorderElement,
  resizeBox,
  updateElement,
  withVariant
});
//# sourceMappingURL=editor-ops.js.map
