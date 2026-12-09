"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var discovery_exports = {};
__export(discovery_exports, {
  DEFAULT_DISCOVERY_TIMEOUT_MS: () => DEFAULT_DISCOVERY_TIMEOUT_MS,
  MDNS_SERVICE_TYPE: () => MDNS_SERVICE_TYPE,
  UDP_DISCOVERY_PORT: () => UDP_DISCOVERY_PORT,
  UDP_REPLY_PORT: () => UDP_REPLY_PORT,
  directedBroadcast: () => directedBroadcast,
  discoverDevices: () => discoverDevices,
  normalizeDeviceId: () => normalizeDeviceId
});
module.exports = __toCommonJS(discovery_exports);
var dgram = __toESM(require("node:dgram"));
var import_node_net = require("node:net");
var os = __toESM(require("node:os"));
var import_awtrix_ng_api = require("awtrix-ng-api");
var import_bonjour_service = require("bonjour-service");
const MDNS_SERVICE_TYPE = "awtrixng";
const UDP_DISCOVERY_PORT = 4210;
const UDP_REPLY_PORT = 4211;
const UDP_REQUEST = "FIND_AWTRIXNG";
const DEFAULT_DISCOVERY_TIMEOUT_MS = 3e3;
const DEFAULT_HTTP_TIMEOUT_MS = 2e3;
function normalizeDeviceId(id) {
  return typeof id === "string" ? id.toLowerCase().replace(/[^0-9a-f]/g, "") : "";
}
function directedBroadcast(address, netmask) {
  const a = address.split(".").map(Number);
  const m = netmask.split(".").map(Number);
  return a.map((octet, i) => (octet | ~m[i] & 255) & 255).join(".");
}
function broadcastTargets() {
  const targets = /* @__PURE__ */ new Set(["255.255.255.255"]);
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const iface of addresses != null ? addresses : []) {
      if (iface.family !== "IPv4" || iface.internal || !iface.netmask) {
        continue;
      }
      const broadcast = directedBroadcast(iface.address, iface.netmask);
      if (broadcast !== iface.address) {
        targets.add(broadcast);
      }
    }
  }
  return [...targets];
}
function browseMdns(timeoutMs, add, log) {
  return new Promise((resolve) => {
    let bonjour;
    try {
      bonjour = new import_bonjour_service.Bonjour(
        void 0,
        (error) => log == null ? void 0 : log.debug(`[discovery] mDNS error: ${String(error)}`)
      );
    } catch (error) {
      log == null ? void 0 : log.debug(`[discovery] mDNS not available: ${error}`);
      resolve();
      return;
    }
    const onUp = (service) => {
      var _a, _b, _c, _d;
      const txt = (_a = service.txt) != null ? _a : {};
      const host = (_d = (_b = service.addresses) == null ? void 0 : _b.find((address) => (0, import_node_net.isIPv4)(address))) != null ? _d : (_c = service.referer) == null ? void 0 : _c.address;
      if (!host || !(0, import_node_net.isIPv4)(host)) {
        log == null ? void 0 : log.debug(`[discovery] mDNS: ${service.name} without IPv4 address`);
        return;
      }
      add({
        id: normalizeDeviceId(txt.id),
        name: typeof txt.name === "string" && txt.name ? txt.name : service.name,
        host,
        port: service.port || 80,
        source: "mdns"
      });
    };
    const browser = bonjour.find({ type: MDNS_SERVICE_TYPE, protocol: "tcp" }, onUp);
    const requery = setTimeout(() => browser.update(), Math.min(1e3, timeoutMs / 2));
    setTimeout(() => {
      clearTimeout(requery);
      try {
        browser.stop();
        bonjour.destroy();
      } catch (error) {
        log == null ? void 0 : log.debug(`[discovery] mDNS cleanup failed: ${error}`);
      }
      resolve();
    }, timeoutMs);
  });
}
function searchUdp(timeoutMs, add, log) {
  return new Promise((resolve) => {
    const socket = dgram.createSocket({ type: "udp4", reuseAddr: true });
    let finished = false;
    const pending = {};
    const finish = () => {
      if (finished) {
        return;
      }
      finished = true;
      clearTimeout(pending.timer);
      try {
        socket.close();
      } catch {
      }
      resolve();
    };
    pending.timer = setTimeout(finish, timeoutMs);
    socket.on("error", (error) => {
      log == null ? void 0 : log.debug(`[discovery] UDP error: ${error.message}`);
      finish();
    });
    socket.on("message", (message, remote) => {
      const reply = message.toString("utf8").trim();
      const match = /^([\w.-]{1,64})(?::(\d{1,5}))?$/.exec(reply);
      if (!match || reply === UDP_REQUEST || !(0, import_node_net.isIPv4)(remote.address)) {
        return;
      }
      add({
        id: "",
        name: match[1],
        host: remote.address,
        port: Number(match[2]) || 80,
        source: "udp"
      });
    });
    socket.bind(UDP_REPLY_PORT, () => {
      try {
        socket.setBroadcast(true);
      } catch (error) {
        log == null ? void 0 : log.debug(`[discovery] UDP broadcast not allowed: ${error}`);
        finish();
        return;
      }
      const request = Buffer.from(UDP_REQUEST);
      for (const target of broadcastTargets()) {
        socket.send(request, UDP_DISCOVERY_PORT, target, (error) => {
          if (error) {
            log == null ? void 0 : log.debug(`[discovery] UDP request to ${target} failed: ${error.message}`);
          }
        });
      }
    });
  });
}
async function checkCandidate(candidate, options) {
  var _a, _b;
  const device = {
    id: candidate.id,
    name: candidate.name,
    host: candidate.host,
    port: candidate.port,
    reachable: false,
    authRequired: false,
    sources: [...candidate.sources].sort()
  };
  try {
    const client = new import_awtrix_ng_api.AwtrixClient({
      host: candidate.host,
      port: candidate.port,
      timeout: (_a = options.httpTimeoutMs) != null ? _a : DEFAULT_HTTP_TIMEOUT_MS,
      auth: options.auth
    });
    const state = await client.device.get();
    device.reachable = true;
    device.id = normalizeDeviceId(state.uid) || device.id;
    device.name = state.hostname || device.name;
    device.version = state.version;
    device.boardType = String(state.boardType);
  } catch (error) {
    if (error instanceof import_awtrix_ng_api.AwtrixApiError && error.isUnauthorized) {
      device.reachable = true;
      device.authRequired = true;
    } else {
      (_b = options.log) == null ? void 0 : _b.debug(`[discovery] ${candidate.host}:${candidate.port} does not answer: ${error}`);
    }
  }
  return device;
}
async function discoverDevices(options = {}) {
  var _a;
  const timeoutMs = (_a = options.timeoutMs) != null ? _a : DEFAULT_DISCOVERY_TIMEOUT_MS;
  const candidates = /* @__PURE__ */ new Map();
  const add = ({ source, ...found }) => {
    var _a2;
    const key = `${found.host}:${found.port}`;
    const known = candidates.get(key);
    if (known) {
      known.id = known.id || found.id;
      known.name = known.name || found.name;
      known.sources.add(source);
    } else {
      candidates.set(key, { ...found, sources: /* @__PURE__ */ new Set([source]) });
      (_a2 = options.log) == null ? void 0 : _a2.debug(`[discovery] ${source}: ${found.name} at ${key}`);
    }
  };
  await Promise.all([browseMdns(timeoutMs, add, options.log), searchUdp(timeoutMs, add, options.log)]);
  const checked = await Promise.all([...candidates.values()].map((candidate) => checkCandidate(candidate, options)));
  const byId = /* @__PURE__ */ new Map();
  const result = [];
  for (const device of checked) {
    const known = device.id ? byId.get(device.id) : void 0;
    if (known) {
      known.sources = [.../* @__PURE__ */ new Set([...known.sources, ...device.sources])].sort();
      continue;
    }
    if (device.id) {
      byId.set(device.id, device);
    }
    result.push(device);
  }
  return result.sort((a, b) => a.name.localeCompare(b.name) || a.host.localeCompare(b.host));
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEFAULT_DISCOVERY_TIMEOUT_MS,
  MDNS_SERVICE_TYPE,
  UDP_DISCOVERY_PORT,
  UDP_REPLY_PORT,
  directedBroadcast,
  discoverDevices,
  normalizeDeviceId
});
//# sourceMappingURL=discovery.js.map
