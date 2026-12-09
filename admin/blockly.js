'use strict';

if (typeof goog !== 'undefined') {
    goog.provide('Blockly.JavaScript.Sendto');
    goog.require('Blockly.JavaScript');
}

Blockly.Translate =
    Blockly.Translate ||
    function (word, lang) {
        lang = lang || systemLang;
        if (Blockly.Words && Blockly.Words[word]) {
            return Blockly.Words[word][lang] || Blockly.Words[word].en;
        } else {
            return word;
        }
    };

/// --- SendTo Awtrix NG --------------------------------------------------
Blockly.Words['awtrix-ng-admin_notification'] = {
    en: 'Awtrix-NG notification',
    de: 'Awtrix-NG Benachrichtigung',
    ru: 'Awtrix-NG уведомление',
    pt: 'Awtrix-NG Notificação',
    nl: 'Awtrix-NG Vertaling',
    fr: 'Awtrix-NG Notification',
    it: 'Awtrix-NG Notifica',
    es: 'Awtrix-NG Alerta',
    pl: 'Awtrix-NG notification',
    uk: 'Awtrix-NG повідомлення',
    'zh-cn': 'Awtrix-NG 发出通知',
};
Blockly.Words['awtrix-ng-admin_playsound'] = {
    en: 'Awtrix-NG Play sound',
    de: 'Awtrix-NG Sound spielen',
    ru: 'Awtrix-NG Играть звук',
    pt: 'Awtrix-NG Tocar som',
    nl: 'Awtrix-NG Speel',
    fr: 'Awtrix-NG Play sound',
    it: 'Awtrix-NG Suoni suono',
    es: 'Awtrix-NG Jugar sonido',
    pl: 'Awtrix-NG Dźwięk',
    uk: 'Awtrix-NG Грати звук',
    'zh-cn': 'Awtrix-NG 声音',
};
Blockly.Words['awtrix-ng-admin_message'] = {
    en: 'Message',
    de: 'Nachricht',
    ru: 'Сообщение',
    pt: 'Mensagem',
    nl: 'Bericht',
    fr: 'Message',
    it: 'Messaggio',
    es: 'Mensaje',
    pl: 'Message',
    uk: 'Новини',
    'zh-cn': '导 言',
};
Blockly.Words['awtrix-ng-admin_color'] = {
    en: 'Color',
    de: 'Farbe',
    ru: 'Цвет',
    pt: 'Cor',
    nl: 'Color',
    fr: 'Couleur',
    it: 'Colore',
    es: 'Color',
    pl: 'Color',
    uk: 'Колір',
    'zh-cn': '科 法 律',
};
Blockly.Words['awtrix-ng-admin_sound'] = {
    en: 'Sound',
    de: 'Ton',
    ru: 'Звук',
    pt: 'Soa',
    nl: 'Sound',
    fr: 'Sound',
    it: 'Suono',
    es: 'Sonido',
    pl: 'Sound',
    uk: 'Звуковий',
    'zh-cn': '保密',
};
Blockly.Words['awtrix-ng-admin_rtttl'] = {
    en: 'Ring Tones Text (RTTTL)',
    de: 'Klingeltontext (RTTTL)',
    ru: 'Текст мелодий звонка (RTTTL)',
    pt: 'Ringtones Text (RTTTL)',
    nl: 'Tekst met beltonen (RTTTL)',
    fr: 'Ring Tones Text (RTTTL)',
    it: 'Suonerie (RTTTL)',
    es: 'Ringtones Text (RTTTL)',
    pl: 'Tekst dzwonków (RTTTL)',
    uk: 'Текст дзвінків (RTTTL)',
    'zh-cn': '铃声文本 (RTTTL)',
};
Blockly.Words['awtrix-ng-admin_icon'] = {
    en: 'Icon',
    de: 'Icon',
    ru: 'Икона',
    pt: 'Ícone',
    nl: 'Icon',
    fr: 'Icon',
    it: 'Icona',
    es: 'Icon',
    pl: 'Ikon',
    uk: 'Ікона',
    'zh-cn': '一. 导言',
};
Blockly.Words['awtrix-ng-admin_repeat'] = {
    en: 'Repetitions',
    de: 'Wiederholungen',
    ru: 'Повторение',
    pt: 'Repetições',
    nl: 'Herhaling',
    fr: 'Répétitions',
    it: 'Ripetizioni',
    es: 'Repeticiones',
    pl: 'Repetycja',
    uk: 'Рекорди',
    'zh-cn': '重复',
};
Blockly.Words['awtrix-ng-admin_duration'] = {
    en: 'Duration (ms)',
    de: 'Dauer (ms)',
    ru: 'Продолжительность (ms)',
    pt: 'Duração (ms)',
    nl: 'Vertaling (ms)',
    fr: 'Durée (ms)',
    it: 'Durata (ms)',
    es: 'Duración (ms)',
    pl: 'Duracja (ms)',
    uk: 'Тривалість (ms)',
    'zh-cn': '期间 (ms)',
};
Blockly.Words['awtrix-ng-admin_stack'] = {
    en: 'Stack',
    de: 'Stapeln',
    ru: 'Стек',
    pt: 'Stack',
    nl: 'Stack',
    fr: 'Stack',
    it: 'Stack',
    es: 'Stack',
    pl: 'Stack',
    uk: 'Стейк',
    'zh-cn': '包装',
};
Blockly.Words['awtrix-ng-admin_wakeup'] = {
    en: 'Wakeup',
    de: 'Aufwecken',
    ru: 'Вакеп',
    pt: 'Acorda',
    nl: 'Wakker worden',
    fr: 'Réveille-toi',
    it: 'Sveglia',
    es: 'Despierta',
    pl: 'Wakeup',
    uk: 'Вейкап',
    'zh-cn': '瓦克鲁',
};
Blockly.Words['awtrix-ng-admin_hold'] = {
    en: 'Hold',
    de: 'Halten',
    ru: 'Стойте',
    pt: 'Espere',
    nl: 'Wacht',
    fr: 'Attendez',
    it: 'Aspetta',
    es: 'Espera',
    pl: 'Trzymaj',
    uk: 'Прованс',
    'zh-cn': '坚持住',
};
Blockly.Words['awtrix-ng-admin_anyInstance'] = {
    en: 'All instances',
    de: 'Alle Instanzen',
    ru: 'Все экземпляры',
    pt: 'Todas as instâncias',
    nl: 'Alle instanties',
    fr: 'Toutes les instances',
    it: 'Tutte le istanze',
    es: 'Todas las instancias',
    pl: 'Wszystkie instancje',
    uk: 'Всі екземпляри',
    'zh-cn': '所有案件',
};
Blockly.Words['awtrix-ng-admin_device'] = {
    en: 'Device (empty = all)',
    de: 'Uhr (leer = alle)',
    ru: 'Устройство (пусто = все)',
    pt: 'Dispositivo (vazio = todos)',
    nl: 'Apparaat (leeg = alle)',
    fr: 'Appareil (vide = tous)',
    it: 'Dispositivo (vuoto = tutti)',
    es: 'Dispositivo (vacío = todos)',
    pl: 'Urządzenie (puste = wszystkie)',
    uk: 'Пристрій (порожньо = усі)',
    'zh-cn': '设备（留空 = 全部）',
};
Blockly.Words['awtrix-ng-admin_app'] = {
    en: 'App layout (instead of text)',
    de: 'App-Layout (statt Text)',
    ru: 'Макет приложения (вместо текста)',
    pt: 'Layout da aplicação (em vez de texto)',
    nl: 'App-lay-out (in plaats van tekst)',
    fr: "Mise en page de l'application (au lieu du texte)",
    it: "Layout dell'app (invece del testo)",
    es: 'Diseño de la aplicación (en lugar de texto)',
    pl: 'Układ aplikacji (zamiast tekstu)',
    uk: 'Макет застосунку (замість тексту)',
    'zh-cn': '应用布局（代替文本）',
};
Blockly.Words['awtrix-ng-admin_tooltip'] = {
    en: 'Send notification to Awtrix',
    de: 'Nachricht senden an Awtrix',
    ru: 'Отправить уведомление в Awtrix',
    pt: 'Enviar notificação para Awtrix',
    nl: 'Stuur een bericht naar Awtrix',
    fr: 'Envoyer la notification à Awtrix',
    it: 'Invia notifica a Awtrix',
    es: 'Enviar notificación a Awtrix',
    pl: 'Powiadomienie Awtrix',
    uk: 'Надіслати повідомлення на Awtrix',
    'zh-cn': '向Awtrix发出通知',
};
Blockly.Words['awtrix-ng-admin_playsound_tooltip'] = {
    en: 'Just use one option (set others to null)',
    de: 'Nur eine Option nutzen (andere auf null setzen)',
    ru: 'Просто используйте один вариант (установите для других значение null)',
    pt: 'Use uma opção (defina outras como nulas)',
    nl: 'Gebruik gewoon één optie (zet andere op null)',
    fr: 'Utilisez une option (nullez les autres)',
    it: "Usa un'opzione (le altre sono nulle)",
    es: 'Solo use una opción (ponga otras en nulo)',
    pl: 'Po prostu użyj jednej opcji (ustaw inne na null)',
    uk: 'Просто використовуйте один варіант (встановіть інші на null)',
    'zh-cn': '只需使用一个选项（将其他选项设置为空）',
};
Blockly.Words['awtrix-ng-admin_help'] = {
    en: 'https://github.com/Beast-Panik/ioBroker.awtrix-ng-admin/blob/main/docs/en/README.md',
    de: 'https://github.com/Beast-Panik/ioBroker.awtrix-ng-admin/blob/main/docs/de/README.md',
};

Blockly.Sendto.blocks['awtrix-ng-admin'] =
    '<block type="awtrix-ng-admin">' +
    '  <field name="INSTANCE"></field>' +
    '  <value name="DEVICE">' +
    '    <shadow type="text">' +
    '      <field name="TEXT"></field>' +
    '    </shadow>' +
    '  </value>' +
    '  <field name="STACK">TRUE</field>' +
    '  <field name="WAKEUP">TRUE</field>' +
    '  <field name="HOLD">FALSE</field>' +
    '  <value name="MESSAGE">' +
    '    <shadow type="text">' +
    '      <field name="TEXT">haus:automation</field>' +
    '    </shadow>' +
    '  </value>' +
    '  <value name="APP">' +
    '    <shadow type="logic_null"></shadow>' +
    '  </value>' +
    '  <value name="COLOR">' +
    '    <shadow type="colour_picker">' +
    '      <field name="COLOUR">#ffffff</field>' +
    '    </shadow>' +
    '  </value>' +
    '  <value name="SOUND">' +
    '    <shadow type="logic_null"></shadow>' +
    '  </value>' +
    '  <value name="ICON">' +
    '    <shadow type="logic_null"></shadow>' +
    '  </value>' +
    '  <value name="REPEAT">' +
    '    <shadow type="math_number">' +
    '      <field name="NUM">1</field>' +
    '    </shadow>' +
    '  </value>' +
    '  <value name="DURATION">' +
    '    <shadow type="math_number">' +
    '      <field name="NUM">7000</field>' +
    '    </shadow>' +
    '  </value>' +
    '</block>';

Blockly.Blocks['awtrix-ng-admin'] = {
    init: function () {
        const options = [];

        if (typeof main !== 'undefined' && main.instances) {
            for (let i = 0; i < main.instances.length; i++) {
                const m = main.instances[i].match(/^system.adapter.awtrix-ng-admin.(\d+)$/);
                if (m) {
                    const n = parseInt(m[1], 10);
                    options.push(['awtrix-ng-admin.' + n, '.' + n]);
                }
            }
        }

        if (!options.length) {
            for (let k = 0; k <= 4; k++) {
                options.push(['awtrix-ng-admin.' + k, '.' + k]);
            }
        }

        options.unshift([Blockly.Translate('awtrix-ng-admin_anyInstance'), '']);

        this.appendDummyInput('INSTANCE')
            .appendField(Blockly.Translate('awtrix-ng-admin_notification'))
            .appendField(new Blockly.FieldDropdown(options), 'INSTANCE');
        this.appendValueInput('DEVICE').appendField(Blockly.Translate('awtrix-ng-admin_device'));
        this.appendValueInput('MESSAGE').appendField(Blockly.Translate('awtrix-ng-admin_message'));
        this.appendValueInput('APP').appendField(Blockly.Translate('awtrix-ng-admin_app'));
        this.appendValueInput('COLOR').appendField(Blockly.Translate('awtrix-ng-admin_color'));
        this.appendValueInput('SOUND').appendField(Blockly.Translate('awtrix-ng-admin_sound'));
        this.appendValueInput('ICON').appendField(Blockly.Translate('awtrix-ng-admin_icon'));
        this.appendValueInput('REPEAT').appendField(Blockly.Translate('awtrix-ng-admin_repeat'));
        this.appendValueInput('DURATION').appendField(Blockly.Translate('awtrix-ng-admin_duration'));
        this.appendDummyInput('STACK_INPUT')
            .appendField(Blockly.Translate('awtrix-ng-admin_stack'))
            .appendField(new Blockly.FieldCheckbox('TRUE'), 'STACK');
        this.appendDummyInput('WAKEUP_INPUT')
            .appendField(Blockly.Translate('awtrix-ng-admin_wakeup'))
            .appendField(new Blockly.FieldCheckbox('TRUE'), 'WAKEUP');
        this.appendDummyInput('HOLD_INPUT')
            .appendField(Blockly.Translate('awtrix-ng-admin_hold'))
            .appendField(new Blockly.FieldCheckbox('FALSE'), 'HOLD');

        this.setInputsInline(false);
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);

        this.setColour(Blockly.Sendto.HUE);
        this.setTooltip(Blockly.Translate('awtrix-ng-admin_tooltip'));
        this.setHelpUrl(Blockly.Translate('awtrix-ng-admin_help'));
    },
};

/**
 * Code of the input DEVICE (null if not connected - the message goes to all devices then)
 *
 * @param block - block with the input DEVICE
 */
function awtrixNgAdminDeviceCode(block) {
    const device = Blockly.JavaScript.valueToCode(block, 'DEVICE', Blockly.JavaScript.ORDER_ATOMIC);
    return device && device !== 'null' && device !== "''" ? device : null;
}

Blockly.JavaScript['awtrix-ng-admin'] = function (block) {
    const device = awtrixNgAdminDeviceCode(block);
    const message = Blockly.JavaScript.valueToCode(block, 'MESSAGE', Blockly.JavaScript.ORDER_ATOMIC);
    const app = Blockly.JavaScript.valueToCode(block, 'APP', Blockly.JavaScript.ORDER_ATOMIC);
    const textColor = Blockly.JavaScript.valueToCode(block, 'COLOR', Blockly.JavaScript.ORDER_ATOMIC);
    const sound = Blockly.JavaScript.valueToCode(block, 'SOUND', Blockly.JavaScript.ORDER_ATOMIC);
    const icon = Blockly.JavaScript.valueToCode(block, 'ICON', Blockly.JavaScript.ORDER_ATOMIC);
    const repeat = Blockly.JavaScript.valueToCode(block, 'REPEAT', Blockly.JavaScript.ORDER_ATOMIC);
    const duration = Blockly.JavaScript.valueToCode(block, 'DURATION', Blockly.JavaScript.ORDER_ATOMIC);

    let stack = block.getFieldValue('STACK');
    stack = stack === 'TRUE' || stack === 'true' || stack === true;

    let wakeup = block.getFieldValue('WAKEUP');
    wakeup = wakeup === 'TRUE' || wakeup === 'true' || wakeup === true;

    let hold = block.getFieldValue('HOLD');
    hold = hold === 'TRUE' || hold === 'true' || hold === true;

    // options of text and app notifications
    const common = [];
    device && common.push('device: ' + device);
    sound && common.push('sound: ' + sound);
    repeat && common.push('repeat: parseInt(' + repeat + ')');
    duration && common.push('durationMs: parseInt(' + duration + ')');
    common.push('stack: ' + stack);
    common.push('wakeup: ' + wakeup);
    common.push('hold: ' + hold);

    const objText = [...common];
    message && objText.push('text: ' + message);
    textColor && objText.push('textColor: String(' + textColor + ').toUpperCase()');
    icon && objText.push('icon: ' + icon);

    const target = `'awtrix-ng-admin${block.getFieldValue('INSTANCE')}'`;

    if (app && app !== 'null' && app !== "''") {
        // layout of an app (with its current values) - the text is sent if the app name is empty
        return (
            `{\n    const awtrixApp = String(${app} ?? '').trim();\n` +
            `    sendTo(${target}, 'notification', awtrixApp ? { ${common.join(', ')}, app: awtrixApp } : { ${objText.join(', ')} });\n}\n`
        );
    }

    return `sendTo(${target}, 'notification', { ${objText.join(', ')} });`;
};

Blockly.Sendto.blocks['awtrix-ng-admin_playsound'] =
    '<block type="awtrix-ng-admin_playsound">' +
    '  <field name="INSTANCE"></field>' +
    '  <value name="DEVICE">' +
    '    <shadow type="text">' +
    '      <field name="TEXT"></field>' +
    '    </shadow>' +
    '  </value>' +
    '  <value name="SOUND">' +
    '    <shadow type="text">' +
    '      <field name="TEXT">...</field>' +
    '    </shadow>' +
    '  </value>' +
    '  <value name="RTTTL">' +
    '    <shadow type="logic_null"></shadow>' +
    '  </value>' +
    '</block>';

Blockly.Blocks['awtrix-ng-admin_playsound'] = {
    init: function () {
        const options = [];

        if (typeof main !== 'undefined' && main.instances) {
            for (let i = 0; i < main.instances.length; i++) {
                const m = main.instances[i].match(/^system.adapter.awtrix-ng-admin.(\d+)$/);
                if (m) {
                    const n = parseInt(m[1], 10);
                    options.push(['awtrix-ng-admin.' + n, '.' + n]);
                }
            }
        }

        if (!options.length) {
            for (let k = 0; k <= 4; k++) {
                options.push(['awtrix-ng-admin.' + k, '.' + k]);
            }
        }

        options.unshift([Blockly.Translate('awtrix-ng-admin_anyInstance'), '']);

        this.appendDummyInput('INSTANCE')
            .appendField(Blockly.Translate('awtrix-ng-admin_playsound'))
            .appendField(new Blockly.FieldDropdown(options), 'INSTANCE');
        this.appendValueInput('DEVICE').appendField(Blockly.Translate('awtrix-ng-admin_device'));
        this.appendValueInput('SOUND').appendField(Blockly.Translate('awtrix-ng-admin_sound'));
        this.appendValueInput('RTTTL').appendField(Blockly.Translate('awtrix-ng-admin_rtttl'));

        this.setInputsInline(false);
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);

        this.setColour(Blockly.Sendto.HUE);
        this.setTooltip(Blockly.Translate('awtrix-ng-admin_playsound_tooltip'));
        this.setHelpUrl(Blockly.Translate('awtrix-ng-admin_help'));
    },
};

Blockly.JavaScript['awtrix-ng-admin_playsound'] = function (block) {
    const device = awtrixNgAdminDeviceCode(block);
    const sound = Blockly.JavaScript.valueToCode(block, 'SOUND', Blockly.JavaScript.ORDER_ATOMIC);
    const rtttl = Blockly.JavaScript.valueToCode(block, 'RTTTL', Blockly.JavaScript.ORDER_ATOMIC);

    // Firmware 1.2.0: exactly one source (stored name of an MP3 / melody, or RTTTL)
    const objText = [];
    device && objText.push('device: ' + device);
    if (sound && sound !== 'null') {
        objText.push('file: ' + sound);
    } else if (rtttl && rtttl !== 'null') {
        objText.push('rtttl: ' + rtttl);
    }

    return `sendTo('awtrix-ng-admin${block.getFieldValue('INSTANCE')}', 'audio', { ${objText.join(', ')} });`;
};
