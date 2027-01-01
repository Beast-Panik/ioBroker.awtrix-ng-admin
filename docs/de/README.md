![Logo](../../admin/awtrix-ng-admin.png)

# ioBroker.awtrix-ng-admin

## Anforderungen

- nodejs 22 (oder neuer)
- js-controller 6.0.11 (oder neuer)
- Admin Adapter 8.3.10 (oder neuer)
- _Awtrix NG_ Gerät mit Firmware-Version _1.3.0_ (oder neuer) - z.B. Ulanzi TC001, Ulanzi TC002

Dieser Adapter ist eine eigenständige Weiterentwicklung von [ioBroker.awtrix-ng](https://github.com/klein0r/ioBroker.awtrix-ng) (Matthias Kleine). **Eine Instanz steuert alle Uhren** - jede Uhr bekommt einen eigenen Ordner mit ihren Datenpunkten.

## Erste Schritte

1. Flashe die Firmware auf das Gerät und füge es zu deinem lokalen Netzwerk per WLAN hinzu - siehe [Dokumentation](https://blueforcer.github.io/awtrix-ng/getting-started/flashing/)
2. Installiere den Adapter awtrix-ng-admin im ioBroker und erstelle eine Instanz (eine Instanz reicht für alle Uhren)
3. Öffne die Instanz-Konfiguration, Tab **Uhren**, und klicke auf **Uhren im Netzwerk suchen**. Die neuen Uhren erscheinen unter **Gefundene Uhren** - hake die gewünschten an, ändere bei Bedarf den Namen (z.B. `kueche`) und klicke auf **Ausgewählte Uhren übernehmen**. Oder trage die Uhren von Hand in die Tabelle **Gespeicherte Uhren** ein (IP-Adresse und Port, Standard ist 80)
4. Speichere die Konfiguration

Beim Adapterstart wird für jede Uhr automatisch nach Firmware-Updates gesucht. Eine manuelle Prüfung lässt sich über `<uhr>.device.firmware.checkUpdate` auslösen. Das Ergebnis wird in `<uhr>.device.firmware.available` und die neueste Version in `<uhr>.device.firmware.latestVersion` angezeigt. `<uhr>.device.firmware.status` zeigt den Prüf- bzw. Installationsstatus und mögliche Fehler. Mit `<uhr>.device.firmware.install` wird ein verfügbares Update heruntergeladen, geprüft und auf dem Gerät installiert. Das Gerät startet anschließend neu.

## Uhren

Die Uhren stehen in der Tabelle **Gespeicherte Uhren** im Tab **Uhren** der Instanz-Konfiguration:

| Spalte | Bedeutung |
|--------|-----------|
| Aktiv | Ausgeschaltete Uhren behalten ihren Ordner, werden aber nicht angesprochen |
| Name | Name des Ordners: Buchstaben, Ziffern, `_` und `-`, max. 32 Zeichen, eindeutig. `info`, `apps` und `all` sind reserviert |
| Status | `online` oder `offline` - die Verbindung der laufenden Instanz zur Uhr (`<uhr>.info.connection`). Leer, solange die Uhr noch nie erreichbar war |
| Modell, Firmware | Live von der Uhr (`<uhr>.meta.model`, `<uhr>.meta.version`), z.B. `TC002` und `1.3.0`. TC001 und andere ESP32-Uhren melden sich nur als `ESP32`. Leer, solange die Uhr noch nie erreichbar war |
| IP / Hostname, Port | Adresse der Uhr im lokalen Netzwerk |
| Geräte-ID (MAC) | uid / WLAN-MAC der Uhr - damit findet die Instanz die Uhr nach einem Wechsel der IP-Adresse wieder |
| Webinterface | Knopf **Öffnen**: öffnet die Weboberfläche der Uhr (`http://<IP>/`) in einem neuen Tab |
| Benutzername, Passwort | Nur wenn die Uhr eine eigene Anmeldung hat - leer bedeutet: Zugangsdaten aus dem Tab Optionen |

Benutzername und Passwort im Tab Optionen gelten für alle Uhren ohne eigene Zugangsdaten in der Tabelle, der HTTP-Timeout gilt für alle Uhren. Das Passwort in der Tabelle wird verschlüsselt gespeichert. Dafür braucht es einen aktuellen Admin (Komponente json-config 10.1.3 oder neuer, ab Mitte Oktober 2026) - ältere Versionen speicherten Passwörter in Tabellen fehlerhaft.

Den Ordner einer Uhr legt die Instanz erst an, wenn sie die Uhr zum ersten Mal erreicht hat - eine falsch eingetragene oder ausgeschaltete Uhr, die nie geantwortet hat, taucht unter den Objekten nicht auf. Ordner von Uhren, die nie erreichbar waren (von älteren Versionen angelegt), löscht die Instanz beim Start. Wird eine Uhr umbenannt oder aus der Tabelle entfernt, löscht die Instanz beim nächsten Start ihren alten Ordner.

### Datenpunkte

```
awtrix-ng-admin.0.info.connection      true, wenn mindestens eine Uhr verbunden ist
awtrix-ng-admin.0.apps.<app>.*        Inhalte aus Skripten (gemeinsam für alle Uhren)
awtrix-ng-admin.0.all.*                geht an alle aktiven Uhren (siehe unten)
awtrix-ng-admin.0.<uhr>.info.connection
awtrix-ng-admin.0.<uhr>.settings.*     Einstellungen der Uhr
awtrix-ng-admin.0.<uhr>.display.*      Display, Helligkeit, Moodlight, Bildschirminhalt
awtrix-ng-admin.0.<uhr>.device.*       Gerät, Firmware, Neustart, Schlafmodus
awtrix-ng-admin.0.<uhr>.indicator.*    die drei Indikator-LEDs
awtrix-ng-admin.0.<uhr>.apps.*         Apps der Uhr (Reihenfolge, aktiviert, in den Vordergrund holen)
awtrix-ng-admin.0.<uhr>.audio.*        Radio, MP3-Dateien, Melodien (falls die Uhr es kann)
awtrix-ng-admin.0.<uhr>.meta.*, .sensor.*, .notification.dismiss, .notification.app
```

### Alle Uhren gleichzeitig

Unter `awtrix-ng-admin.0.all` gehen Schreibzugriffe an **alle aktiven Uhren** der Tabelle, die schon einen Ordner haben - auch an Uhren, die gerade erst hinzugekommen sind:

- Alle schreibbaren Datenpunkte einer Uhr gibt es dort ein zweites Mal, z.B. `all.display.power`, `all.settings.brightness.brightness`, `all.display.moodlight.*`, `all.indicator.1.*`, `all.notification.dismiss`, `all.apps.next` oder `all.device.reboot`. Ein Wert dort wird bei jeder aktiven Uhr in den gleichnamigen Datenpunkt geschrieben. Ausnahme: die Firmware (`device.firmware.*`) - ein Update installierst du pro Uhr.
- `all.notification.text`: ein Text zeigt sofort eine Benachrichtigung auf allen aktiven Uhren. Symbol, Textfarbe, Dauer, Halten (`hold`), Aufwecken (`wakeup`) und Ton nimmt sie aus den Datenpunkten daneben (`all.notification.icon`, `.textColor`, `.durationMs`, `.hold`, `.wakeup`, `.sound`) - diese also vorher setzen.
- `all.notification.json`: eine Benachrichtigung mit allen Optionen als JSON, z.B. `{"text": "Hallo", "icon": "37620", "durationMs": 5000}`. Mit `"device": "kueche"` geht sie nur an diese Uhr.
- `all.notification.app`: der Name einer App (Tab Apps) zeigt sie mit den aktuellen Werten einmal als Benachrichtigung auf allen Uhren, die die App zeigen. Dauer, Halten, Aufwecken und Ton kommen aus den Datenpunkten daneben.

### Uhren im Netzwerk finden

Der Knopf **Uhren im Netzwerk suchen** sucht Awtrix-NG-Geräte im lokalen Netzwerk (die Instanz muss laufen). Er nutzt beide Wege, die die Firmware anbietet:

- **mDNS** (Dienst `_awtrixng._tcp`): funktioniert auch über Subnetze hinweg, wenn der Router mDNS weiterleitet
- **UDP-Broadcast** (`FIND_AWTRIXNG` an Port 4210, Antwort an Port 4211): nur im selben Subnetz, für Netzwerke ohne mDNS

Jedes gefundene Gerät wird mit `GET /api/v1/device` geprüft. Die Suche trennt dann:

- **Neue Uhren** (weder Geräte-ID noch Adresse stehen unter **Gespeicherte Uhren**) erscheinen in der Liste **Gefundene Uhren** - mit einem Namen aus ihrem Hostnamen (z.B. `awtrixng-112233`), Modell, Firmware, Adresse und einem Knopf zum Webinterface. Gibst du der Uhr in ihrer Weboberfläche einen eigenen Hostnamen (z.B. `kueche`), wird dieser vorgeschlagen. Hake die gewünschten Uhren an (alle sind vorausgewählt), ändere bei Bedarf den Namen und klicke auf **Ausgewählte Uhren übernehmen**: Sie wandern in die Tabelle **Gespeicherte Uhren**. Die Liste der gefundenen Uhren selbst wird nicht gespeichert.
- **Gespeicherte Uhren** bleiben in ihrer Tabelle: Die Suche trägt nur eine geänderte Adresse oder eine fehlende Geräte-ID ein. Modell, Firmware und Status zeigt die Tabelle live von der Uhr - auch bei einer gerade übernommenen Uhr: Die Werte erscheinen, sobald die Instanz sie nach dem Speichern erreicht hat, ohne die Seite neu zu laden.

Die Meldung nennt die Uhren mit Modell und Firmware, z.B. `kueche (TC002, 1.3.0)`. Anschließend die Konfiguration speichern.

Mit einer Geräte-ID prüft die Instanz, ob sie mit der richtigen Uhr spricht: Antwortet unter der eingestellten Adresse eine andere Uhr oder gar keine, sucht sie die Uhr im Netzwerk (höchstens alle 5 Minuten). Hat sie eine neue IP-Adresse, wird diese in der Tabelle gespeichert und die Instanz startet neu. Ohne Geräte-ID ist das für diese Uhr abgeschaltet. Steht nur eine Geräte-ID ohne Adresse in der Tabelle, sucht die Instanz die Uhr beim Start.

In Skripten: `sendTo('awtrix-ng-admin.0', 'discover', { timeoutMs: 3000 }, result => ...)` antwortet mit `{ error: null, devices: [...] }`, `sendTo('awtrix-ng-admin.0', 'getDevices', {}, list => ...)` mit den Namen der eingerichteten Uhren.

## FAQ (häufig gestellte Fragen)

**Kann man Logikwerte (true/false) mit anderen Texten ersetzen?**

Erstelle dafür einfach einen Alias in `alias.0` vom Typ `string` (Zeichenkette) und konvertiere den Logikwert mit einer Lesefunktion in einen beliebigen anderen Wert (beispielsweise `val ? 'offen' : 'geschlossen'`). *Das ist ein Standard-Feature vom ioBroker und hat nichts direkt mit diesem Adapter zu tun.*

**Kann ein anderes Zahlenformat hinterlegt werden?**

Alle Zustände vom Typ Zahl (common.type `number`) werden in Apps so formatiert, wie es im ioBroker konfiguriert ist. Das Standard-Format des Systems kann in den Instanz-Einstellungen (Tab Optionen) überschrieben werden. Zahlen können in den folgenden Formaten dargestellt werden:

- System-Standard
- `xx.xxx,xx`
- `xx,xxx.xx` (US-Format)
- `xxxxx,xx`
- `xxxxx.xx` (US-Format)

**Kann man den Zugriff auf die Weboberfläche der Awtrix NG beschränken?**

Ja, der Zugriff kann auf dem Gerät mit einem Benutzernamen und Passwort geschützt werden. Diese Zugangsdaten müssen dann ebenfalls in den Instanz-Einstellungen hinterlegt werden. Sie gelten für alle Uhren ohne eigene Zugangsdaten. Hat eine Uhr andere Zugangsdaten, trage sie in der Uhren-Tabelle bei dieser Uhr ein.

**Wie funktioniert die halten-Option bei Benachrichtigungen?**

Wenn eine Benachrichtigung mit der Option `hold: true` gesendet wird, bleibt der Text auf dem Display so lange stehen, bis die Benachrichtigung bestätigt wird. Das kann entweder über den mittleren Taster auf dem Gerät passieren, oder indem der Zustand `<uhr>.notification.dismiss` auf `true` gesetzt wird.

**Einige Zustandsänderungen werden nicht sofort dargestellt.**

Falls ein Zustand sehr oft geändert wird (z.B. jede Sekunde), werden einige Änderungen ignoriert und nicht übertragen, damit die Last auf dem Gerät gering gehalten wird. Dafür hat jede App eine eigene "Block-Zeit", welche global in den Instanz-Einstellungen konfiguriert werden kann. Die Standard-Zeit ist 3 Sekunden. Es ist nicht empfohlen, ein Wert kleiner als 3 zu setzen.

## Apps auf mehreren Uhren

Apps werden **einmal** im Tab **Apps** der Instanz-Konfiguration angelegt. Bei jeder App hakst du unter „Auf welchen Uhren?“ an, wo sie erscheint. Die Auswahl braucht eine laufende Instanz.

Jede Uhr hat für jede ihrer Apps eigene Zustände (`<uhr>.apps.<name>.enabled`, `.slot`, `.activate`, ...): Reihenfolge und Sichtbarkeit lassen sich also pro Uhr einstellen.

## Blockly und JavaScript

`sendTo` / messagebox kann genutzt werden um

- eine einmalige Notification / Benachrichtigung darzustellen (mit Text, Ton, Symbol, ...)
- einen Ton abzuspielen

Mit dem Parameter `device` wählst du die Uhren: ein Name (`'kueche'`), mehrere Namen durch Komma getrennt (`'kueche,flur'`) oder eine Liste (`['kueche', 'flur']`). Ohne `device` geht die Nachricht an alle aktiven Uhren.

Die Antwort ist `{ error, data, results }`:

- `error` ist `null`, wenn alle Uhren erfolgreich waren - sonst z.B. `"flur: API is not connected (device offline ?)"`. Bei einem unbekannten Namen wird nichts gesendet.
- `results` enthält die Antwort jeder Uhr: `{ kueche: { error: null, data: {...} }, flur: {...} }`
- `data` ist die Antwort der Uhr, wenn genau eine Uhr angesprochen wurde

### Benachrichtigungen

Sende eine einmalige Benachrichtigung an die Uhr `kueche`:

```javascript
sendTo(
    'awtrix-ng-admin.0',
    'notification',
    {
        device: 'kueche', // optional - ohne device: alle Uhren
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

Das Nachrichten-Objekt unterstützt dabei alle Optionen, welche in der Firmware verfügbar sind. Siehe [Dokumentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) für Details.

*Außerdem kann ein Blockly-Block verwendet werden um die Benachrichtigung zu erstellen (dort werden nicht alle verfügbaren Optionen angeboten). Im Feld „Uhr“ steht der Name der Uhr - leer bedeutet alle Uhren.*

Eine Benachrichtigung kann auch eine App aus dem Tab Apps mit ihren aktuellen Werten zeigen - z.B. eine App „klingel“ mit Symbol und Text:

```javascript
sendTo('awtrix-ng-admin.0', 'notification', { app: 'klingel', durationMs: 8000, sound: 'gong' });
```

Mit `app` zählen nur `name`, `hold`, `stack`, `wakeup`, `sound`, `durationMs` und `repeat`, Text-Optionen werden ignoriert. Eine Uhr, die die App nicht zeigt, antwortet mit einem Fehler. Der Blockly-Block hat dafür das Feld „App (statt Text)“, der Datenpunkt `<uhr>.notification.app` macht dasselbe für eine Uhr.

### Töne

Töne sind auf dem Gerät gespeicherte MP3-Dateien oder Melodien (RTTTL), die in der Weboberfläche des Gerätes gepflegt werden. Sie werden über ihren Namen abgespielt - ohne Dateiendung.

Um einen (vorher angelegten) Ton namens `beispiel` auf allen Uhren abzuspielen:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { file: 'beispiel' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

Das Nachrichten-Objekt unterstützt dabei alle Optionen, welche in der Firmware verfügbar sind. Siehe [Dokumentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) für Details.

*Es kann ein Blockly-Block verwendet werden, um diesen Aufruf noch einfacher zu verwenden.*

Um einen eigenen Klingelton nur auf der Uhr `flur` abzuspielen:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { device: 'flur', rtttl: 'beep:d=4,o=5,b=120:c,e,g' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

Ein Name oder eine Liste von Alternativen für bestimmte Uhren: `{ device: 'kueche', sound: ['gong', { rtttl: '...' }] }`.

### Hilfe für Skripte und KI-Agenten

`sendTo('awtrix-ng-admin.0', 'help', {})` antwortet mit `{ help, commands }`: eine Beschreibung aller Nachrichten und Zustände für KI-Agenten (z.B. pi-agent) und Skript-Autoren, sowie die Liste aller Befehle mit `write` (`true`, wenn der Befehl etwas am Gerät verändert). Das funktioniert auch, wenn alle Uhren offline sind.

## Radio

Uhren mit Internetradio (z.B. Ulanzi TC002) erhalten den Kanal `<uhr>.audio.radio`. Die Funktion wird automatisch erkannt (Capabilities des Gerätes) - auf Geräten ohne Radio (z.B. TC001) werden diese Objekte nicht angelegt.

- `<uhr>.audio.radio.<Sender>.playing` - `true` spielt den Sender ab, `false` stoppt ihn (falls dieser Sender gerade läuft). Der Zustand zeigt außerdem an, ob der Sender gerade abgespielt wird.
- `<uhr>.audio.radio.<Sender>.url` - Stream-URL des Senders (nur lesend)
- `<uhr>.audio.radio.playing` / `<uhr>.audio.radio.station` / `<uhr>.audio.radio.title` - aktueller Wiedergabestatus (nur lesend)
- `<uhr>.audio.radio.stop` - stoppt das Radio

Die Sender werden in der Weboberfläche des Gerätes gepflegt. Werden dort Sender hinzugefügt oder entfernt, werden die Objekte automatisch angelegt bzw. gelöscht (Prüfung alle 60 Sekunden). In ioBroker können keine Sender hinzugefügt oder entfernt werden.

## MP3-Dateien

Geräte, die MP3-Dateien abspielen können (z.B. Ulanzi TC002), erhalten den Kanal `<uhr>.audio.mp3`. Die Funktion wird automatisch erkannt (Capabilities des Gerätes).

- `<uhr>.audio.mp3.<Datei>.playing` - `true` spielt die Datei ab, `false` stoppt sie (falls diese Datei gerade läuft). Der Zustand zeigt außerdem an, ob die Datei gerade abgespielt wird.
- `<uhr>.audio.mp3.<Datei>.size` - Dateigröße in Bytes (nur lesend)
- `<uhr>.audio.mp3.playing` / `<uhr>.audio.mp3.file` - aktueller Wiedergabestatus (nur lesend)
- `<uhr>.audio.mp3.stop` - stoppt die Wiedergabe

Die Dateien werden in der Weboberfläche des Gerätes hochgeladen und gelöscht. Die Objekte werden automatisch angelegt bzw. gelöscht (Prüfung alle 60 Sekunden). Töne von Skripten werden nicht aufgelistet.

## Melodien

Geräte mit Summer erhalten den Kanal `<uhr>.audio.melody` mit allen auf dem Gerät gespeicherten Melodien (RTTTL).

- `<uhr>.audio.melody.<Melodie>.play` - spielt die Melodie ab
- `<uhr>.audio.melody.<Melodie>.rtttl` / `<uhr>.audio.melody.<Melodie>.duration` - RTTTL und Dauer in ms (nur lesend)
- `<uhr>.audio.melody.stop` - stoppt die Wiedergabe

Das Gerät meldet nicht, ob eine Melodie gerade abgespielt wird - daher gibt es einen Button `play` statt eines Schalters `playing`. Die Melodien werden in der Weboberfläche des Gerätes gepflegt (ungültige Melodien werden nicht aufgelistet). Die Objekte werden automatisch angelegt bzw. gelöscht (Prüfung alle 60 Sekunden).

**Hinweis:** Das Stoppen einer Melodie oder einer MP3-Datei stoppt alle Töne (Melodien und MP3-Dateien).

## Apps

**App-Namen müssen eindeutig sein und dürfen Buchstaben (A-Z, a-z), Ziffern (0-9), `_` und `-` enthalten (max. 32 Zeichen). Keine Leerzeichen oder andere Sonderzeichen.** Der Editor wandelt andere Zeichen um (`Küche oben` wird `Kueche_oben`).

Die folgenden Namen sind von internen Apps oder dem Gerät reserviert und können nicht verwendet werden: `Time`, `Date`, `Temperature`, `Humidity`, `Battery`, `Status`, `active`, `next`, `prev`, `previous`, `order`, `ioBrokerReserve`.

Jede App hat auf jeder Uhr, auf der sie läuft, die folgenden Zustände:

- `<uhr>.apps.<name>.enabled` - wenn dieser Zustand auf `false` (falsch) gesetzt wird, wird die App auf dem Gerät deaktiviert und nicht mehr dargestellt. Dies ist nützlich, um bestimmte Apps z.B. nur tagsüber oder in bestimmten Zeiträumen darzustellen.
- `<uhr>.apps.<name>.slot` - Position der App in der Schleife (0 = erste App). Um die Reihenfolge zu ändern, einfach die neue Position einer App setzen - alle anderen Apps werden automatisch verschoben (wie bei Drag & Drop). Die Positionen aller Apps sind immer fortlaufend nummeriert.
- `<uhr>.apps.<name>.activate` - holt die App in den Vordergrund. Dieser Zustand hat die Rolle `button` und erlaubt nur den boolschen Wert `true` (andere Werte führen zu einer Warnung im Log)
- `<uhr>.apps.<name>.present` - `true`, wenn die App auf dem Gerät vorhanden ist (nur lesend)
- `<uhr>.apps.<name>.lastError` - letzte Fehlermeldung des Gerätes beim Übertragen oder Entfernen der App (nur lesend)

Die Reihenfolge und der Aktiviert-Zustand der Apps werden von ioBroker verwaltet. Änderungen am Gerät (z.B. über die Weboberfläche) werden bei der nächsten Synchronisation überschrieben. Die Reihenfolge des Gerätes wird nur für neue Apps verwendet.

Ist die Option "Apps löschen, wenn die Instanz gestoppt wird" aktiviert, werden die Apps aus dem Tab Apps mit einer Lebensdauer übertragen und alle 5 Minuten erneut gesendet. So verschwinden diese Apps auch dann vom Gerät, wenn die Instanz nicht mehr läuft (z.B. nach einem Absturz).

### Apps anlegen und gestalten

Der Tab **Apps** der Instanz-Konfiguration zeigt alle Apps als Kacheln mit Live-Bild (Admin 8.3.10 oder neuer). **Neue App** öffnet die Vorlagen:

| Vorlage | Inhalt |
|---------|--------|
| Eigene Uhr | Uhrzeit, darunter wechseln Datum, Wochentag und deine Werte |
| Uhr mit Kalender | Kalenderblatt, Uhrzeit und Wochentagsleiste |
| Mehrere Bereiche | das Display ist geteilt, jeder Bereich zeigt eigene Inhalte |
| Wert anzeigen, Wert mit Symbol, Zwei Werte | Werte von Datenpunkten mit Einheit |
| Balken, Diagramm | wie voll ein Wert ist, Verlauf der letzten Werte |
| Alexa-Timer | Restzeit eines laufenden Timers vor einem großen Balken |
| Per Skript | dein Skript schreibt den Text |
| Laufschrift | ein eigener Text, der durchläuft |

Ein Klick auf eine Kachel öffnet die App. Änderungen kommen auf die Uhren, sobald du die Einstellungen speicherst. **Auf Uhr zeigen** schickt den aktuellen Stand sofort für 10 Sekunden an eine Uhr.

**Bereiche:** Das Display besteht aus einem oder mehreren Bereichen (höchstens 8). „Display aufteilen“ legt sie mit einem Klick an. Du kannst einen Bereich mit der Maus verschieben und an der blauen Ecke größer oder kleiner ziehen; die Pfeiltasten verschieben ihn um ein Pixel, Umschalt + Pfeiltasten ändern die Größe.

**Inhalte:** Ein einzelner Inhalt bleibt stehen, mehrere wechseln sich ab („Nächster Inhalt nach“). Möglich sind der Wert eines Datenpunkts, eigener Text, Uhrzeit, Datum, Wochentag, ein laufender Alexa-Timer und Text aus einem Skript. Je Inhalt stellst du ein:

- **Darstellung:** Text, Symbol und Text, nur Symbol, Balken oder Diagramm. Symbole sind die Namen der auf der Uhr gespeicherten Symbole. Diagramme brauchen einen Verlaufs-Adapter (z.B. history, sql), der den Datenpunkt aufzeichnet, und werden im eingestellten Abstand neu gelesen (Tab Optionen, Vorgabe 300 Sekunden).
- **Laufschrift:** Läuft automatisch (wenn der Text zu lang ist), immer oder nie, dazu das Tempo. Ein Lauftext läuft immer ganz durch, bevor der nächste Inhalt oder die nächste App kommt.
- **Farbe**, auch abhängig vom Wert (unter / über einem Grenzwert). Mit „Ausprobieren“ siehst du die Wirkung in der Vorschau.
- Unter **Format und Farben:** Farbe, Schriftgröße, Text davor und danach, Nachkommastellen, Einheit.
- **Veraltete Werte:** Ebenfalls unter „Format und Farben“ legst du fest, nach wie vielen Minuten ohne neuen Wert „--“ statt des alten Werts erscheint (leer = nie). Maßgeblich ist, wann der Datenpunkt zuletzt geschrieben wurde. Manche Adapter schreiben nur, wenn sich der Wert ändert - wähle die Zeit dann so lang, dass ein gleichbleibender Wert nicht als veraltet gilt.
- Uhrzeit, Datum und Wochentag haben dort weitere Einstellungen, siehe [Uhrzeit, Datum und Wochentag gestalten](#uhrzeit-datum-und-wochentag-gestalten).
- **Text davor und danach** können eine eigene Farbe haben und kleiner sein als der Wert, unten oder oben ausgerichtet. Die Farbe bleibt gleich, auch wenn sich die des Werts nach einem Grenzwert richtet. Klein geht nur, wenn der Wert daneben größer Platz hat: Der Bereich braucht mindestens 8 Pixel Höhe, und die Schriftgröße darf keine der beiden kleinen sein. Sonst und in Laufschriften sind alle Teile gleich groß, die Farben bleiben. Die Einheit gehört zum Wert; soll sie anders aussehen, schalte sie aus und schreibe sie in „Text danach“.

Die Schriftgröße „So groß wie möglich“ zeigt kurze Texte in Bereichen ab 10 Pixel Höhe in doppelter Größe. „Klein, Ziffern breit und fett“ ist 5 Pixel hoch wie „Klein“, die Ziffern sind aber 5 statt 3 Pixel breit (nicht in Laufschriften). „Mittel“ braucht 8 Pixel Höhe, „Groß“ 10. Passt eine Größe nicht, nimmt der Adapter die nächstkleinere.

**Große und kleine Uhr:** Eine App hat eine Aufteilung für die TC002 (52x16) und eine für die TC001 und andere Uhren mit 32x8 Pixeln. Du kannst jeden Bereich pro Größe ausblenden. Uhren mit 32x8 Pixeln können nur einen Text laufen lassen, und nur über die ganze Breite (rechts neben einem Symbol geht auch). Andere zu lange Texte werden dort abgeschnitten - der Editor weist darauf hin, und der Grund steht in `<uhr>.apps.<name>.lastError`. Hat eine App für eine Uhr keinen Inhalt, erscheint sie dort nicht.

**So läuft deine Uhr:** Unter den Kacheln siehst du das echte Bild jeder Uhr und die Reihenfolge ihrer Apps, auch der eingebauten. Häkchen und Pfeile wirken dort sofort, ohne Speichern.

### Uhrzeit, Datum und Wochentag gestalten

| Inhalt | Darstellung | Einstellungen |
|--------|-------------|---------------|
| Uhrzeit | Text | Sekunden (gleich groß oder klein, unten oder oben), Doppelpunkt (steht still, blinkt oder blendet weich wie bei der eingebauten Uhr), Stunde ein- oder zweistellig, 12-Stunden-Uhr mit oder ohne AM / PM, eigene Farben für Doppelpunkt und Sekunden |
| Uhrzeit | Sekundenbalken | füllt sich jede Minute; Farbe und Rest des Balkens |
| Uhrzeit | Binäruhr | mit oder ohne Sekunden; Farben für Stunden, Minuten und Sekunden |
| Datum | Text | Reihenfolge, Trennzeichen, Jahr (keins, 26, 2026), Monat als Name, Wochentag davor |
| Datum | Kalenderblatt | oben Monat oder Wochentag; Farben für Kopf, Zahl und Papier. Der Text im Kopf braucht 13 x 11 Pixel |
| Datum | Monatsübersicht | ein Kästchen je Tag, heute hervorgehoben; Woche ab Montag oder Sonntag, drei Farben |
| Wochentag | Text | ganzer oder kurzer Name |
| Wochentag | Wochentagsleiste | sieben Striche, heute hervorgehoben; Woche ab Montag oder Sonntag, drei Farben |

Eine Uhrzeit mit Sekunden oder blinkendem Doppelpunkt läuft nie als Laufschrift. Passt sie nicht in den Bereich, wird sie abgeschnitten, und der Editor weist darauf hin. `16:08:34` passt auf der TC002 über die ganze Breite in doppelter Größe.

Kleine Sekunden stehen ohne Doppelpunkt direkt neben den Minuten. Dafür müssen die übrigen Ziffern größer sein: Der Bereich braucht mindestens 8 Pixel Höhe und genug Breite, und die Schriftgröße darf keine der beiden kleinen sein. Sonst erscheint die Uhrzeit wie gewohnt, etwa auf Uhren mit 32x8 Pixeln.

Weich blenden kann der Doppelpunkt nur auf der TC002, auf Uhren mit 32x8 Pixeln blinkt er stattdessen.

Das Gerät kennt in Apps keine laufende Uhrzeit. Deshalb überträgt der Adapter eine App mit Sekunden, Sekundenbalken oder blinkendem Doppelpunkt jede Sekunde, alle anderen Uhren einmal pro Minute. Bei schlechtem WLAN kann eine Sekunde ausfallen oder verspätet erscheinen. „Auf Uhr zeigen“ ist ein Standbild, dort laufen die Sekunden nicht weiter.

### Eigene Uhr statt der eingebauten Uhrzeit

Lege eine App mit der Vorlage „Eigene Uhr“ an, speichere und schalte unter „So läuft deine Uhr“ die eingebaute App `Time` aus.

Fällt ioBroker aus, verschwindet die eigene Uhr spätestens nach 2,5 Minuten von selbst. Damit das Display dann nicht dunkel bleibt, installiert der Adapter auf der Uhr das kleine Skript `ioBrokerReserve`: Es zeigt die Uhrzeit, solange die eigene Uhr fehlt. Das Skript kommt nur auf Uhren, auf denen eine App mit Uhrzeit, Datum oder Wochentag läuft und `Time` ausgeschaltet ist, und wird wieder entfernt, wenn es nicht mehr gebraucht wird. Skripte müssen auf der Uhr erlaubt sein.

### Alexa-Timer

Zeigt die Restzeit laufender Timer deiner Echo-Geräte. Voraussetzung ist der Adapter [alexa2](https://github.com/Apollon77/ioBroker.alexa2) mit eingeschalteter Push-Verbindung: Er schreibt für jedes Echo eine Liste der Timer (`alexa2.<n>.Echo-Devices.<gerät>.Timer.activeTimerList`). Ein neuer Timer erscheint wenige Sekunden nach der Ansage.

Der Inhalt „Timer“ zeigt die Restzeit (immer als `00:12:34`), den Namen des Timers (sonst den des Echos), die Uhrzeit des Endes oder einen Balken. Für die letzten Sekunden kannst du eine andere Farbe wählen. Unter „Timer“ gelten für die ganze App:

| Einstellung | Wirkung |
| --- | --- |
| Restzeit darstellen als | **Großer Balken im Hintergrund** (Vorgabe): füllt die ganze Anzeige und wird kürzer. **Rahmen einfarbig:** läuft von oben in der Mitte nach beiden Seiten ab. **Rahmen Regenbogen:** dasselbe mit einem umlaufenden Farbverlauf. **Nur die Zeit:** ohne Darstellung. |
| Farbe, andere Farbe in den letzten Sekunden | für Balken und einfarbigen Rahmen, vorgegeben sind 60 Sekunden. Bei kurzen Timern gilt sie höchstens für das letzte Drittel. |
| App nur zeigen, solange ein Timer läuft | Ohne Timer ist die App nicht auf der Uhr. Ausgeschaltet bleibt sie in der Schleife, der Timer-Inhalt wird ohne Timer ausgelassen. |
| Dauerhaft anzeigen, bis der Timer endet | Die Uhr wechselt beim Start eines Timers zur App und bleibt dort. Sonst erscheint sie im Wechsel mit den anderen Apps. |
| Mehrere Timer abwechselnd zeigen | Wechsel alle 5 Sekunden. Ausgeschaltet zeigt die App nur den nächsten Timer. |
| Wenn ein Timer abgelaufen ist | Meldung, Meldung mit Ton oder nichts. Abgebrochene Timer lösen keine Meldung aus. |
| Echo-Geräte | welche Echos berücksichtigt werden. Alexa-Apps und Multiroom-Gruppen stehen nicht zur Auswahl, ihre Timer zählen aber mit, solange alle Geräte gewählt sind. |

Für den Regenbogen legt der Adapter auf der Uhr das animierte Symbol `ioBrokerRainbow52x16` ab. Uhren mit 32x8 Pixeln können das nicht: Dort springt der Verlauf einmal pro Sekunde weiter, und neben dem Rahmen bleibt nur Platz für eine kleine Zeile.

Die Timer kommen über die Amazon-Server. Verlass dich bei Wichtigem auf den Ton des Echos, nicht allein auf die Uhr.

### Inhalte aus Skripten

Für jeden Inhalt „Aus Skript“ gibt es nach dem Speichern einen Datenpunkt `awtrix-ng-admin.0.apps.<app>.<inhalt>`, **einmal für alle Uhren**; den genauen Namen zeigt der Editor. Schreibe dort den Wert hinein: Text oder Zahl, für Balken eine Zahl, für Diagramme eine JSON-Liste von Zahlen, z.B. `[1,3,2]`.

```javascript
setState('awtrix-ng-admin.0.apps.Waschmaschine.text', 'Wäsche ist fertig');
```

Wechseln sich mehrere Inhalte ab, wird ein leerer Text aus einem Skript übersprungen.
