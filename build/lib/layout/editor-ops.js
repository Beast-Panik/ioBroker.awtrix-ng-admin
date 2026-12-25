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
  moveBox: () => moveBox,
  resizeBox: () => resizeBox
});
module.exports = __toCommonJS(editor_ops_exports);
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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  moveBox,
  resizeBox
});
//# sourceMappingURL=editor-ops.js.map
