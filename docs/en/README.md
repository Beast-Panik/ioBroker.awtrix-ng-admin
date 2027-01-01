![Logo](../../admin/awtrix-ng-admin.png)

# ioBroker.awtrix-ng-admin

## Requirements

- nodejs 22 (or later)
- js-controller 6.0.11 (or later)
- Admin Adapter 8.3.10 (or later)
- _Awtrix NG_ device with firmware _1.3.0_ (or later) - e.g. Ulanzi TC001, Ulanzi TC002

This adapter is an independent further development of [ioBroker.awtrix-ng](https://github.com/klein0r/ioBroker.awtrix-ng) (Matthias Kleine). **One instance controls all devices** - each device gets its own folder with its states.

## Getting started

1. Flash the firmware on your device and add it to your WiFi network - see [documentation](https://blueforcer.github.io/awtrix-ng/getting-started/flashing/)
2. Install the adapter awtrix-ng-admin in ioBroker and add an instance (one instance is enough for all devices)
3. Open the instance configuration, tab **Devices**, and click **Search devices in the network**. The new devices are listed under **Found devices** - check the ones you want, change the name if you like (e.g. `kitchen`) and click **Adopt selected devices**. Or enter your devices in the table **Saved devices** (IP address and port, default is 80)
4. Save the configuration

The adapter automatically checks for firmware updates of each device at startup. A manual check can be triggered with `<device>.device.firmware.checkUpdate`. The result is shown in `<device>.device.firmware.available`, and the latest version in `<device>.device.firmware.latestVersion`. `<device>.device.firmware.status` reports check/install progress and errors. Use `<device>.device.firmware.install` to download, verify, and install an available update. The device will reboot afterwards.

## Devices

The devices are listed in the table **Saved devices** of the tab **Devices** of the instance configuration:

| Column | Meaning |
|--------|---------|
| Active | Disabled devices keep their folder, but are not contacted |
| Name | Name of the folder: letters, digits, `_` and `-`, max. 32 characters, unique. `info`, `apps` and `all` are reserved |
| Status | `online` or `offline` - connection of the running instance to the device (`<device>.info.connection`). Empty as long as the device has never been reached |
| Model, Firmware | Live from the device (`<device>.meta.model`, `<device>.meta.version`), e.g. `TC002` and `1.3.0`. TC001 and other ESP32 devices just report `ESP32`. Empty as long as the device has never been reached |
| IP / Hostname, Port | Address of the device in the local network |
| Device ID (MAC) | uid / Wi-Fi MAC of the device - used to find the device again after its IP address has changed |
| Web interface | Button **Open**: opens the web interface of the device (`http://<IP>/`) in a new tab |
| Username, Password | Just if the device has its own login - empty means: credentials of the tab Options |

Username and password of the tab Options apply to all devices without own credentials in the table, the HTTP timeout applies to all devices. The password of the table is stored encrypted. This needs a current admin (component json-config 10.1.3 or later, from mid October 2026) - older versions stored passwords of tables incorrectly.

The instance creates the folder of a device when it reached the device for the first time - a mistyped or disabled device which has never answered does not appear in the object tree. Folders of devices which have never been reached (created by older versions) are deleted on start. If a device is renamed or removed from the table, the instance deletes its old folder on the next start.

### States

```
awtrix-ng-admin.0.info.connection         true if at least one device is connected
awtrix-ng-admin.0.apps.<app>.*            contents of scripts (shared by all devices)
awtrix-ng-admin.0.all.*                   goes to all enabled devices (see below)
awtrix-ng-admin.0.<device>.info.connection
awtrix-ng-admin.0.<device>.settings.*     settings of the device
awtrix-ng-admin.0.<device>.display.*      display, brightness, mood light, screen content
awtrix-ng-admin.0.<device>.device.*       device, firmware, reboot, sleep
awtrix-ng-admin.0.<device>.indicator.*    the three indicator LEDs
awtrix-ng-admin.0.<device>.apps.*         apps of the device (order, enabled, bring to front)
awtrix-ng-admin.0.<device>.audio.*        radio, MP3 files, melodies (if supported by the device)
awtrix-ng-admin.0.<device>.meta.*, .sensor.*, .notification.dismiss, .notification.app
```

### All devices at once

Writes below `awtrix-ng-admin.0.all` go to **all enabled devices** of the table which already have a folder - also to devices which have just been added:

- All writable states of a device exist there a second time, e.g. `all.display.power`, `all.settings.brightness.brightness`, `all.display.moodlight.*`, `all.indicator.1.*`, `all.notification.dismiss`, `all.apps.next` or `all.device.reboot`. A value there is written to the state of the same name of each enabled device. Exception: the firmware (`device.firmware.*`) - install an update per device.
- `all.notification.text`: a text shows a notification on all enabled devices at once. Icon, text color, duration, hold, wakeup and sound are taken from the states next to it (`all.notification.icon`, `.textColor`, `.durationMs`, `.hold`, `.wakeup`, `.sound`) - so set them first.
- `all.notification.json`: a notification with all options as JSON, e.g. `{"text": "Hello", "icon": "37620", "durationMs": 5000}`. With `"device": "kitchen"` it goes to this device only.
- `all.notification.app`: the name of an app (tab Apps) shows it once with the current values as a notification on all devices which show the app. Duration, hold, wakeup and sound come from the states next to it.

### Find devices in the network

The button **Search devices in the network** searches Awtrix NG devices in the local network (the instance has to run). It uses both ways the firmware offers:

- **mDNS** (service `_awtrixng._tcp`): also works across subnets if the router forwards mDNS
- **UDP broadcast** (`FIND_AWTRIXNG` to port 4210, answer to port 4211): only within the same subnet, for networks without mDNS

Each device found is checked with `GET /api/v1/device`. Then the search separates:

- **New devices** (neither device ID nor address are under **Saved devices**) are listed under **Found devices** - with a name from their hostname (e.g. `awtrixng-112233`), model, firmware, address and a button to the web interface. If you give the device its own hostname in its web interface (e.g. `kitchen`), this one is suggested. Check the devices you want (all are preselected), change the name if you like and click **Adopt selected devices**: they move to the table **Saved devices**. The list of found devices itself is not saved.
- **Saved devices** stay in their table: the search just fills in a changed address or a missing device ID. The table shows model, firmware and status live from the device - for a device just adopted too: the values appear as soon as the instance has reached it after saving, without reloading the page.

The message names the devices with model and firmware, e.g. `kitchen (TC002, 1.3.0)`. Save the configuration afterwards.

With a device ID, the instance checks that it talks to the right device: if another device answers at the configured address, or no device answers at all, it searches the device in the network (at most every 5 minutes). If the device has a new IP address, it is saved in the table and the instance restarts. Leave the device ID empty to switch this off for the device. If the table contains just a device ID without address, the instance searches the device on startup.

In scripts: `sendTo('awtrix-ng-admin.0', 'discover', { timeoutMs: 3000 }, result => ...)` answers `{ error: null, devices: [...] }`, `sendTo('awtrix-ng-admin.0', 'getDevices', {}, list => ...)` the names of the configured devices.

## FAQ

**Is it possible to replace boolean values with other text (not true/false)?**

Just create an alias in `alias.0` of type `string` and convert your `boolean` value into any other text with a read function (like `val ? 'open' : 'closed'`). *This is an ioBroker feature and not related to this adapter.*

**Can I define a custom number format?**

All states (of common.type `number`) are formatted in apps as configured in the system settings of ioBroker. It is possible to override the system format in the instance configuration (tab Options). Numbers can be formatted in the following styles:

- System default
- `xx.xxx,xx`
- `xx,xxx.xx` (US-Format)
- `xxxxx,xx`
- `xxxxx.xx` (US-Format)

**Is it possible to protect web ui of the device?**

Yes, access can be protected with a user name and a password on the device. These credentials must then also be entered in the instance configuration. They apply to all devices without own credentials. If a device has other credentials, enter them in the device table for this device.

**How does the hold option in notifications work?**

When sending a notification with `hold: true`, the text will stay on the display until the notification will be confirmed. This can either happen with a press on the middle button of the device, or by setting the state `<device>.notification.dismiss` to `true`.

**Some state changes are not displayed immediately.**

If your states changes very often (like every second), some changes will be ignored to prevent frequent requests to the device. Each app has a global "block time" which is configurable in the instance configuration. The default block time is 3 seconds. It is not recommended to set a lower value than 3.

## Apps on several devices

Apps are created **once** in the tab **Apps** of the instance configuration. For each app you check the devices which show it under "On which clocks?". The selection needs a running instance.

Each device has its own states for each of its apps (`<device>.apps.<name>.enabled`, `.slot`, `.activate`, ...): order and visibility can be set per device.

## Blockly and JavaScript

`sendTo` / message box can be used to

- send one time notifications (with text, sound, icon, ...)
- play a custom sound

The parameter `device` selects the devices: a name (`'kitchen'`), several names separated by commas (`'kitchen,hall'`) or a list (`['kitchen', 'hall']`). Without `device` the message goes to all enabled devices.

The answer is `{ error, data, results }`:

- `error` is `null` if all devices succeeded - otherwise e.g. `"hall: API is not connected (device offline ?)"`. Nothing is sent if a name is unknown.
- `results` contains the answer of each device: `{ kitchen: { error: null, data: {...} }, hall: {...} }`
- `data` is the answer of the device if exactly one device was addressed

### Notifications

Send a "one time" notification to the device `kitchen`:

```javascript
sendTo(
    'awtrix-ng-admin.0',
    'notification',
    {
        device: 'kitchen', // optional - without device: all devices
        text: 'haus:automation',
        textColor: '#E2671F', // optional
        icon: '37620', // optional
        durationMs: 5000, // optional
        repeat: 1, // optional
        stack: true, // optional
        wakeup: true, // optional
        hold: false // optional
    },
    (res) => {
        if (res && res.error) {
            console.error(res.error);
        }
    }
);
```

The message object supports all available options of the firmware. See [documentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) for details.

*You can also use a Blockly block to send a notification (doesn't provide all available options). The field "Device" takes the name of the device - empty means all devices.*

A notification can also show an app of the tab Apps with its current values - e.g. a "doorbell" app with icon and text:

```javascript
sendTo('awtrix-ng-admin.0', 'notification', { app: 'doorbell', durationMs: 8000, sound: 'gong' });
```

With `app` just `name`, `hold`, `stack`, `wakeup`, `sound`, `durationMs` and `repeat` are used, text options are ignored. A device on which the app is not shown answers an error. The Blockly block has the field "App (instead of text)" for it, the state `<device>.notification.app` does the same for one device.

### Sounds

Sounds are MP3 files or melodies (RTTTL) stored on the device (maintained in the web interface of the device). They are played by their name - without file extension.

To play a (previously created) sound with the name `example` on all devices:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { file: 'example' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

The message object supports all available options of the firmware. See [documentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) for details.

*You can also use a Blockly block to play a sound.*

To play a custom ringtone on the device `hall` only:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { device: 'hall', rtttl: 'beep:d=4,o=5,b=120:c,e,g' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

A name or a list of alternatives for selected devices: `{ device: 'kitchen', sound: ['gong', { rtttl: '...' }] }`.

### Help for scripts and AI agents

`sendTo('awtrix-ng-admin.0', 'help', {})` answers `{ help, commands }`: a description of all messages and states for AI agents (e.g. pi-agent) and script authors, and the list of all commands with `write` (`true` if the command has an effect on the device). This also works while all devices are offline.

## Radio

Devices with internet radio (e.g. Ulanzi TC002) get the channel `<device>.audio.radio`. The feature is detected automatically (capabilities of the device) - on devices without radio (e.g. TC001), these objects are not created.

- `<device>.audio.radio.<station>.playing` - `true` plays the station, `false` stops it (if this station is playing). The state also shows if the station is currently playing.
- `<device>.audio.radio.<station>.url` - stream URL of the station (read only)
- `<device>.audio.radio.playing` / `<device>.audio.radio.station` / `<device>.audio.radio.title` - current playback state (read only)
- `<device>.audio.radio.stop` - stops the radio

The stations are maintained in the web interface of the device. The objects are created and deleted automatically when stations are added or removed there (checked every 60 seconds). Stations cannot be added or removed in ioBroker.

## MP3 files

Devices which can play MP3 files (e.g. Ulanzi TC002) get the channel `<device>.audio.mp3`. The feature is detected automatically (capabilities of the device).

- `<device>.audio.mp3.<file>.playing` - `true` plays the file, `false` stops it (if this file is playing). The state also shows if the file is currently playing.
- `<device>.audio.mp3.<file>.size` - file size in bytes (read only)
- `<device>.audio.mp3.playing` / `<device>.audio.mp3.file` - current playback state (read only)
- `<device>.audio.mp3.stop` - stops the playback

The files are uploaded and deleted in the web interface of the device. The objects are created and deleted automatically (checked every 60 seconds). Sounds of scripts are not listed.

## Melodies

Devices with a buzzer get the channel `<device>.audio.melody` with all melodies (RTTTL) stored on the device.

- `<device>.audio.melody.<melody>.play` - plays the melody
- `<device>.audio.melody.<melody>.rtttl` / `<device>.audio.melody.<melody>.duration` - RTTTL and duration in ms (read only)
- `<device>.audio.melody.stop` - stops the playback

The device does not report if a melody is playing - that's why there is a button `play` instead of a switch `playing`. The melodies are maintained in the web interface of the device (invalid melodies are not listed). The objects are created and deleted automatically (checked every 60 seconds).

**Note:** Stopping a melody or an MP3 file stops all sounds (melodies and MP3 files).

## Apps

**App names must be unique and may contain letters (A-Z, a-z), digits (0-9), `_` and `-` (max. 32 characters). No whitespaces or other special characters.** The editor converts other characters (`Living room` becomes `Living_room`).

The following names are used by internal apps or the device and cannot be used: `Time`, `Date`, `Temperature`, `Humidity`, `Battery`, `Status`, `active`, `next`, `prev`, `previous`, `order`, `ioBrokerReserve`.

Each app has the following states on each device which shows it:

- `<device>.apps.<name>.enabled` - if set to `false`, the app is disabled on the device and will not be displayed anymore. This is useful, if a certain app should only be displayed during day time or in a given time range.
- `<device>.apps.<name>.slot` - position of the app in the loop (0 = first app). To change the order, just set the new position of an app - all other apps are shifted automatically (like drag and drop). The positions of all apps are always numbered consecutively.
- `<device>.apps.<name>.activate` - bring that app to front. This state has the role `button` and allows just the value `true` (other values will raise a warning)
- `<device>.apps.<name>.present` - `true` if the app exists on the device (read only)
- `<device>.apps.<name>.lastError` - last error message of the device when transferring or removing the app (read only)

The order and the enabled state of the apps are managed by ioBroker. Changes made on the device (e.g. via web interface) are overwritten with the next synchronization. The order of the device is just used for new apps.

If the option "Delete apps when instance is stopped" is enabled, the apps of the tab Apps are transferred with a lifetime and are transferred again every 5 minutes. So these apps will also disappear from the device if the instance is not running anymore (e.g. after a crash).

### Create and design apps

The tab **Apps** of the instance configuration shows all apps as tiles with a live picture (Admin 8.3.10 or later). **New app** opens the templates:

| Template | Content |
|----------|---------|
| Own clock | the time, below it date, weekday and your values in turn |
| Clock with calendar | calendar sheet, time and the days of the week |
| Several areas | the display is split, each area shows its own contents |
| Show a value, Value with icon, Two values | values of states with their unit |
| Bar, Chart | how full a value is, the course of the last values |
| Alexa timer | time left of a running timer in front of a large bar |
| By script | your script writes the text |
| Scrolling text | your own text that runs across |

A click on a tile opens the app. Changes are transferred to the devices when you save the settings. **Show on clock** sends the current state to a device at once, for 10 seconds.

**Areas:** the display consists of one or more areas (8 at most). "Split the display" creates them with one click. Drag an area with the mouse, the blue corner changes its size; the arrow keys move it by one pixel, Shift + arrow keys change the size.

**Contents:** a single content stays, several take turns ("Next content after"). Possible contents are the value of a state, your own text, time, date, weekday, a running Alexa timer and a text of a script. For each content you set:

- **Display as:** text, icon and text, icon only, bar or chart. Icons are the names of the icons stored on the device. Charts need a history adapter (e.g. history, sql) which records the state, and are read again in the configured interval (tab Options, default 300 seconds).
- **Scrolling:** automatically (if the text is too long), always or never, and the speed. A scrolling text always runs through completely before the next content or app is shown.
- **Color**, also depending on the value (below / above a limit). "Try out" shows the effect in the preview.
- Under **Format and colors:** color, size of the text, text before and after, decimals, unit.
- **Outdated values:** Also under "Format and colors" you can set after how many minutes without a new value "--" is shown instead of the old value (empty = never). What counts is when the state was written the last time. Some adapters only write if the value changes - then choose a time that is long enough for a value that stays the same.
- Time, date and weekday have further settings there, see [Design time, date and weekday](#design-time-date-and-weekday).
- **Text before and after** can have their own color and be smaller than the value, at its bottom or top. The color stays the same, even if that of the value depends on a limit. Small is only possible if there is room for a larger value next to it: the area needs a height of at least 8 pixels, and the size of the text must be neither of the two small ones. Otherwise and in scrolling texts all parts have the same size, the colors stay. The unit belongs to the value; to give it another look, switch it off and write it into "Text after".

The size "As large as possible" shows short texts in areas with a height of 10 pixels or more in double size. "Small, wide and bold digits" is 5 pixels high like "Small", but its digits are 5 instead of 3 pixels wide (not in scrolling texts). "Medium" needs a height of 8 pixels, "Large" 10. If a size does not fit, the adapter uses the next smaller one.

**Large and small clock:** an app has one arrangement for the TC002 (52x16) and one for the TC001 and other devices with 32x8 pixels. Each area can be hidden per size. Devices with 32x8 pixels can scroll one text only, and only across the whole width (also to the right of an icon). Other texts which are too long are cut off there - the editor points it out, and the reason is in `<device>.apps.<name>.lastError`. If an app has no content for a device, it is not shown there.

**What your clock shows:** below the tiles you see the real picture of each device and the order of its apps, the built-in ones too. Check marks and arrows take effect there at once, without saving.

### Design time, date and weekday

| Content | Display as | Settings |
|---------|------------|----------|
| Time | text | seconds (same size or small, at the bottom or top), colon (does not blink, blinks or fades softly like that of the built-in clock), hour with one or two digits, 12-hour clock with or without AM / PM, own colors for colon and seconds |
| Time | bar of the seconds | fills up every minute; color and rest of the bar |
| Time | binary clock | with or without seconds; colors of hours, minutes and seconds |
| Date | text | order, separator, year (none, 26, 2026), name of the month, weekday in front |
| Date | calendar sheet | month or weekday at the top; colors of head, number and paper. The text at the top needs 13 x 11 pixels |
| Date | month at a glance | one box per day, today highlighted; week starts on Monday or Sunday, three colors |
| Weekday | text | full or short name |
| Weekday | days of the week | seven lines, today highlighted; week starts on Monday or Sunday, three colors |

A time with seconds or a blinking colon never scrolls. If it does not fit into its area, it is cut off and the editor points it out. `16:08:34` fits across the whole width of the TC002 in double size.

Small seconds are shown right next to the minutes, without a colon. For this the other digits have to be larger: the area needs a height of at least 8 pixels and enough width, and the size of the text must be neither of the two small ones. Otherwise the time is shown as usual, e.g. on devices with 32x8 pixels.

Only the TC002 can fade the colon, on devices with 32x8 pixels it blinks instead.

Apps on the device have no running time. So the adapter transfers an app with seconds, a bar of the seconds or a blinking colon every second, all other clocks once a minute. With a poor WiFi connection a second may be missing or appear late. "Show on clock" is a still picture, the seconds do not run there.

### Own clock instead of the built-in time

Create an app with the template "Own clock", save, and switch off the built-in app `Time` under "What your clock shows".

If ioBroker fails, the own clock disappears by itself after 2.5 minutes at the latest. So that the display does not stay dark, the adapter installs the small script `ioBrokerReserve` on the device: it shows the time as long as the own clock is missing. The script is only installed on devices which show an app with time, date or weekday while `Time` is switched off, and it is removed when it is not needed anymore. Scripts have to be allowed on the device.

### Alexa timer

Shows the time left of running timers of your Echo devices. It needs the adapter [alexa2](https://github.com/Apollon77/ioBroker.alexa2) with the push connection switched on: it writes a list of the timers for each Echo (`alexa2.<n>.Echo-Devices.<device>.Timer.activeTimerList`). A new timer appears a few seconds after you have set it.

The content "Timer" shows the time left (always as `00:12:34`), the name of the timer (else that of the Echo), the time when it ends or a bar. The last seconds can have another color. The settings under "Timer" apply to the whole app:

| Setting | Effect |
| --- | --- |
| Show the time left as | **Large bar in the background** (default): fills the whole display and gets shorter. **Frame, one color:** runs out from the middle of the upper edge to both sides. **Frame, rainbow:** the same with colors running around it. **Numbers only:** nothing is drawn. |
| Color, other color for the last seconds | for the bar and the frame in one color, 60 seconds by default. With short timers it covers the last third at most. |
| Show the app only while a timer is running | Without a timer the app is not on the clock. Switched off it stays in the loop, the timer is left out while none is running. |
| Stay on the display until the timer ends | The clock switches to the app when a timer starts and stays there. Else the app appears in turn with the others. |
| Show several timers in turn | Changes every 5 seconds. Switched off, the app shows the next timer only. |
| When a timer has ended | Message, message with sound or nothing. Cancelled timers do not cause a message. |
| Echo devices | which Echos are considered. Alexa apps and multiroom groups are not listed, but their timers count as long as all devices are selected. |

For the rainbow the adapter stores the animated icon `ioBrokerRainbow52x16` on the clock. Clocks with 32x8 pixels cannot show it: there the colors move on once per second, and the frame leaves room for one small line only.

The timers come from the servers of Amazon. For important things rely on the sound of the Echo, not on the clock alone.

### Contents of scripts

For each content "From a script" there is a state `awtrix-ng-admin.0.apps.<app>.<content>` after saving, **once for all devices**; the editor shows the exact name. Write the value there: text or number, for bars a number, for charts a JSON list of numbers, e.g. `[1,3,2]`.

```javascript
setState('awtrix-ng-admin.0.apps.Washer.text', 'Laundry is done');
```

If several contents take turns, an empty text of a script is skipped.
