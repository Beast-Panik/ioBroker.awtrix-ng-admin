/**
 * Script for the clocks which shows the time while the own clock app is missing (ioBroker is not running): the device
 * removes that app when its lifetime ends, and shows nothing at all if the built-in time is switched off.
 */

/** Name of the script on the device */
export const CLOCK_RESERVE_NAME = 'ioBrokerReserve';

/**
 * Source of the script. It asks its own device every few seconds whether the app exists and takes a turn only while
 * it does not.
 *
 * @param appName - name of the clock app
 * @param display - size of the display
 * @param display.width - width in pixels
 * @param display.height - height in pixels
 * @param authorization - value of the HTTP header "Authorization" (devices with a login)
 */
export function clockReserveScript(
    appName: string,
    display: { width: number; height: number },
    authorization?: string,
): string {
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(appName) || (authorization && !/^Basic [A-Za-z0-9+/=]+$/.test(authorization))) {
        throw new Error('invalid name or login');
    }
    // "00:00" is 18 pixels wide and 5 high
    const x = Math.max(Math.floor((display.width - 18) / 2), 0);
    const y = Math.floor((display.height - 5) / 2) + 5;
    const headers = authorization ? `, 'headers': {'Authorization': "${authorization}"}` : '';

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
