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
var clock_reserve_exports = {};
__export(clock_reserve_exports, {
  CLOCK_RESERVE_NAME: () => CLOCK_RESERVE_NAME,
  clockReserveScript: () => clockReserveScript
});
module.exports = __toCommonJS(clock_reserve_exports);
const CLOCK_RESERVE_NAME = "ioBrokerReserve";
function clockReserveScript(appName, display, authorization) {
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(appName) || authorization && !/^Basic [A-Za-z0-9+/=]+$/.test(authorization)) {
    throw new Error("invalid name or login");
  }
  const x = Math.max(Math.floor((display.width - 18) / 2), 0);
  const y = Math.floor((display.height - 5) / 2) + 5;
  const headers = authorization ? `, 'headers': {'Authorization': "${authorization}"}` : "";
  return `# @name ${CLOCK_RESERVE_NAME}
# @desc Shows the time while ioBroker is not running
import string

class Reserve
  var away, count

  def init()
    self.away = false
    self.count = 0
  end

  def loop()
    self.count += 1
    if self.count < 10 return end
    self.count = 0
    http.get("http://127.0.0.1/api/v1/apps", / b, st -> self.on_apps(b, st),
             {'find': "\\"name\\":\\"${appName}\\"", 'keep': 120${headers}})
  end

  def on_apps(body, status)
    if status != 200 return end
    var was = self.away
    self.away = body == nil || string.find(body, "\\"present\\":true") < 0
    if self.away && !was rotation.show() end
  end

  def should_show()
    return self.away
  end

  def draw()
    clear()
    if hour() >= 0
      text(${x}, ${y}, format("%02d:%02d", hour(), minute()), 0xFFFFFF)
    end
  end
end

return Reserve()
`;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CLOCK_RESERVE_NAME,
  clockReserveScript
});
//# sourceMappingURL=clock-reserve.js.map
