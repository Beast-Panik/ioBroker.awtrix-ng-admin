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
var device_config_exports = {};
__export(device_config_exports, {
  DEVICE_NAME_PATTERN: () => DEVICE_NAME_PATTERN,
  RESERVED_DEVICE_NAMES: () => RESERVED_DEVICE_NAMES,
  adoptFoundDevices: () => adoptFoundDevices,
  appMatchesDevice: () => appMatchesDevice,
  boardName: () => boardName,
  checkDeviceName: () => checkDeviceName,
  describeDiscoveredDevice: () => describeDiscoveredDevice,
  labelDiscoveredDevice: () => labelDiscoveredDevice,
  mergeDiscoveredDevices: () => mergeDiscoveredDevices,
  resolveDeviceAuth: () => resolveDeviceAuth,
  resolveTargetDevices: () => resolveTargetDevices,
  suggestDeviceName: () => suggestDeviceName,
  validateDevices: () => validateDevices
});
module.exports = __toCommonJS(device_config_exports);
var import_discovery = require("./discovery");
const DEVICE_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;
const RESERVED_DEVICE_NAMES = ["info", "apps", "all"];
const DEFAULT_PORT = 80;
function checkDeviceName(name) {
  if (typeof name !== "string" || !name) {
    return "name is missing";
  }
  if (!DEVICE_NAME_PATTERN.test(name)) {
    return `name "${name}" is invalid (allowed: A-Z, a-z, 0-9, _ and -, max. 32 characters)`;
  }
  if (RESERVED_DEVICE_NAMES.includes(name.toLowerCase())) {
    return `name "${name}" is reserved`;
  }
  return null;
}
function validateDevices(rows) {
  const devices = [];
  const errors = [];
  const names = /* @__PURE__ */ new Set();
  for (const [index, row] of (Array.isArray(rows) ? rows : []).entries()) {
    if (!row || typeof row !== "object") {
      continue;
    }
    const entry = row;
    const name = typeof entry.name === "string" ? entry.name.trim() : "";
    const nameError = checkDeviceName(name);
    if (nameError) {
      errors.push(`device ${index + 1}: ${nameError}`);
      continue;
    }
    if (names.has(name.toLowerCase())) {
      errors.push(`device ${index + 1}: name "${name}" is used more than once`);
      continue;
    }
    names.add(name.toLowerCase());
    const port = Number(entry.port);
    devices.push({
      enabled: entry.enabled !== false,
      name,
      host: typeof entry.host === "string" ? entry.host.trim() : "",
      port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT,
      deviceId: typeof entry.deviceId === "string" ? entry.deviceId.trim() : "",
      userName: typeof entry.userName === "string" ? entry.userName.trim() : "",
      userPassword: typeof entry.userPassword === "string" ? entry.userPassword : ""
    });
  }
  return { devices, errors };
}
function resolveDeviceAuth(device, fallback) {
  var _a, _b;
  if (device.userName) {
    return { username: device.userName, password: (_a = device.userPassword) != null ? _a : "" };
  }
  if (fallback.userName) {
    return { username: fallback.userName, password: (_b = fallback.userPassword) != null ? _b : "" };
  }
  return void 0;
}
const BOARD_NAMES = { tc002: "TC002", awtrixng: "ESP32", linux: "Linux" };
function boardName(boardType) {
  var _a;
  return boardType ? (_a = BOARD_NAMES[boardType.toLowerCase()]) != null ? _a : boardType : "";
}
function describeDiscoveredDevice(device) {
  var _a;
  const parts = [boardName(device.boardType), (_a = device.version) != null ? _a : ""].filter(Boolean);
  if (parts.length === 0 && device.authRequired) {
    parts.push("login required");
  }
  return parts.join(", ");
}
function labelDiscoveredDevice(name, device) {
  const details = describeDiscoveredDevice(device);
  return details ? `${name} (${details})` : name;
}
function suggestDeviceName(device, taken) {
  const used = new Set([...taken].map((n) => n.toLowerCase()));
  let base = String(device.name || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/_{2,}/g, "_").replace(/^[_-]+|[_-]+$/g, "");
  if (!base) {
    base = device.id ? `clock_${device.id.slice(-6)}` : "clock";
  }
  if (RESERVED_DEVICE_NAMES.includes(base)) {
    base = `clock_${base}`;
  }
  base = base.slice(0, 32);
  let name = base;
  for (let i = 2; used.has(name.toLowerCase()); i++) {
    const suffix = `_${i}`;
    name = `${base.slice(0, 32 - suffix.length)}${suffix}`;
  }
  return name;
}
function tableRows(rows) {
  return (Array.isArray(rows) ? rows : []).filter((row) => row && typeof row === "object").map((row) => {
    const entry = row;
    const port = Number(entry.port);
    return {
      ...entry,
      enabled: entry.enabled !== false,
      name: typeof entry.name === "string" ? entry.name : "",
      host: typeof entry.host === "string" ? entry.host : "",
      port: Number.isInteger(port) && port > 0 ? port : DEFAULT_PORT,
      deviceId: typeof entry.deviceId === "string" ? entry.deviceId : "",
      userName: typeof entry.userName === "string" ? entry.userName : "",
      // still encrypted - kept as it is
      userPassword: typeof entry.userPassword === "string" ? entry.userPassword : ""
    };
  });
}
function mergeDiscoveredDevices(rows, found) {
  var _a;
  const devices = tableRows(rows);
  const newDevices = [];
  const matches = [];
  const setInfo = (row, device) => {
    const model = boardName(device.boardType);
    if (model) {
      row.model = model;
    }
    if (device.version) {
      row.firmware = device.version;
    }
  };
  for (const device of found) {
    const byId = device.id ? devices.find((d) => (0, import_discovery.normalizeDeviceId)(d.deviceId) === device.id) : void 0;
    const byAddress = devices.find((d) => d.host === device.host && d.port === device.port);
    if (byId) {
      const changed = byId.host !== device.host || byId.port !== device.port;
      if (changed) {
        byId.host = device.host;
        byId.port = device.port;
      }
      setInfo(byId, device);
      matches.push({ name: byId.name || device.name, device, status: changed ? "updated" : "known" });
    } else if (byAddress) {
      const changed = !!device.id && !(0, import_discovery.normalizeDeviceId)(byAddress.deviceId);
      if (changed) {
        byAddress.deviceId = device.id;
      }
      setInfo(byAddress, device);
      matches.push({ name: byAddress.name || device.name, device, status: changed ? "updated" : "known" });
    } else {
      const name = suggestDeviceName(device, [...devices.map((d) => d.name), ...newDevices.map((d) => d.name)]);
      newDevices.push({
        adopt: true,
        name,
        host: device.host,
        port: device.port,
        deviceId: device.id,
        model: boardName(device.boardType),
        firmware: (_a = device.version) != null ? _a : ""
      });
      matches.push({ name, device, status: "new" });
    }
  }
  return { devices, found: newDevices, matches };
}
function adoptFoundDevices(rows, foundRows) {
  const devices = tableRows(rows);
  const found = (Array.isArray(foundRows) ? foundRows : []).filter((row) => row && typeof row === "object").map((row) => {
    const entry = row;
    const port = Number(entry.port);
    return {
      adopt: entry.adopt === true,
      name: typeof entry.name === "string" ? entry.name.trim() : "",
      host: typeof entry.host === "string" ? entry.host.trim() : "",
      port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT,
      deviceId: typeof entry.deviceId === "string" ? entry.deviceId.trim() : "",
      model: typeof entry.model === "string" ? entry.model : "",
      firmware: typeof entry.firmware === "string" ? entry.firmware : ""
    };
  });
  const names = new Set(devices.map((d) => d.name.trim().toLowerCase()));
  const errors = [];
  const adopt = found.filter((row) => row.adopt);
  for (const row of adopt) {
    const nameError = checkDeviceName(row.name);
    if (nameError) {
      errors.push(nameError);
    } else if (names.has(row.name.toLowerCase())) {
      errors.push(`name "${row.name}" is used more than once`);
    }
    names.add(row.name.toLowerCase());
  }
  if (errors.length) {
    return { devices, found, adopted: [], errors };
  }
  for (const row of adopt) {
    devices.push({
      enabled: true,
      name: row.name,
      host: row.host,
      port: row.port,
      deviceId: row.deviceId,
      userName: "",
      userPassword: "",
      model: row.model,
      firmware: row.firmware
    });
  }
  return {
    devices,
    found: found.filter((row) => !row.adopt),
    adopted: adopt.map((row) => row.name),
    errors
  };
}
function resolveTargetDevices(selector, devices) {
  let names;
  if (selector === void 0 || selector === null || selector === "") {
    names = [];
  } else if (typeof selector === "string") {
    names = selector.split(",");
  } else if (Array.isArray(selector) && selector.every((n) => typeof n === "string")) {
    names = selector;
  } else {
    return { targets: [], error: 'Parameter "device" must be a name or a list of names' };
  }
  names = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
  if (names.length === 0) {
    const targets = devices.filter((d) => d.enabled).map((d) => d.name);
    return { targets, error: targets.length === 0 ? "No enabled device configured" : null };
  }
  const unknown = names.filter((n) => !devices.some((d) => d.name === n));
  if (unknown.length > 0) {
    return {
      targets: [],
      error: `Unknown device: ${unknown.join(", ")} (configured: ${devices.map((d) => d.name).join(", ") || "-"})`
    };
  }
  const disabled = names.filter((n) => devices.some((d) => d.name === n && !d.enabled));
  if (disabled.length > 0) {
    return { targets: [], error: `Device is disabled: ${disabled.join(", ")}` };
  }
  return { targets: names, error: null };
}
function appMatchesDevice(app, deviceName) {
  const names = (typeof app.devices === "string" ? app.devices.split(",") : Array.isArray(app.devices) ? app.devices : []).map((name) => String(name).trim()).filter(Boolean);
  return names.length === 0 || names.includes(deviceName);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEVICE_NAME_PATTERN,
  RESERVED_DEVICE_NAMES,
  adoptFoundDevices,
  appMatchesDevice,
  boardName,
  checkDeviceName,
  describeDiscoveredDevice,
  labelDiscoveredDevice,
  mergeDiscoveredDevices,
  resolveDeviceAuth,
  resolveTargetDevices,
  suggestDeviceName,
  validateDevices
});
//# sourceMappingURL=device-config.js.map
