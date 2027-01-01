/**
 * Texts of the app editor. Each entry: en | de | ru | pt | nl | fr | it | es | pl | uk | zh-cn
 */
const LANGS = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'] as const;

const TEXTS: Record<string, string> = {
    myApps: 'My apps|Meine Apps|Мои приложения|As minhas aplicações|Mijn apps|Mes applications|Le mie app|Mis aplicaciones|Moje aplikacje|Мої застосунки|我的应用',
    newApp: 'New app|Neue App|Новое приложение|Nova aplicação|Nieuwe app|Nouvelle application|Nuova app|Nueva aplicación|Nowa aplikacja|Новий застосунок|新建应用',
    noApps: 'No app yet. Start with a template.|Noch keine App. Fang mit einer Vorlage an.|Приложений пока нет. Начните с шаблона.|Ainda não há aplicações. Comece com um modelo.|Nog geen app. Begin met een sjabloon.|Aucune application. Commencez par un modèle.|Ancora nessuna app. Inizia da un modello.|Aún no hay aplicaciones. Empiece con una plantilla.|Brak aplikacji. Zacznij od szablonu.|Застосунків ще немає. Почніть із шаблону.|还没有应用。从模板开始。',
    show: 'Show|Anzeigen|Показывать|Mostrar|Tonen|Afficher|Mostra|Mostrar|Pokaż|Показувати|显示',
    allDevices:
        'all clocks|alle Uhren|все часы|todos os relógios|alle klokken|toutes les horloges|tutti gli orologi|todos los relojes|wszystkie zegary|усі годинники|所有时钟',
    noDevice:
        'on no clock|auf keiner Uhr|ни на одних часах|em nenhum relógio|op geen klok|sur aucune horloge|su nessun orologio|en ningún reloj|na żadnym zegarze|на жодному годиннику|没有时钟',
    onClock:
        'What your clock shows|So läuft deine Uhr|Что показывают часы|O que o relógio mostra|Wat je klok toont|Ce que montre votre horloge|Cosa mostra l’orologio|Lo que muestra su reloj|Co pokazuje zegar|Що показує годинник|时钟显示的内容',
    onClockHint:
        'The clock shows its apps in this order, the built-in ones too. Changes here take effect at once.|Die Uhr zeigt ihre Apps in dieser Reihenfolge, auch die eingebauten. Änderungen hier wirken sofort.|Часы показывают приложения в этом порядке, включая встроенные. Изменения здесь действуют сразу.|O relógio mostra as aplicações por esta ordem, incluindo as integradas. As alterações aqui têm efeito imediato.|De klok toont de apps in deze volgorde, ook de ingebouwde. Wijzigingen hier werken meteen.|L’horloge affiche ses applications dans cet ordre, y compris celles intégrées. Les changements ici sont immédiats.|L’orologio mostra le app in questo ordine, anche quelle integrate. Le modifiche qui hanno effetto subito.|El reloj muestra las aplicaciones en este orden, también las integradas. Los cambios aquí se aplican al momento.|Zegar pokazuje aplikacje w tej kolejności, także wbudowane. Zmiany tutaj działają od razu.|Годинник показує застосунки в цьому порядку, також вбудовані. Зміни тут діють одразу.|时钟按此顺序显示应用（包括内置应用）。此处的更改立即生效。',
    offline:
        'The clock is not reachable.|Die Uhr ist nicht erreichbar.|Часы недоступны.|O relógio não está acessível.|De klok is niet bereikbaar.|L’horloge n’est pas joignable.|L’orologio non è raggiungibile.|El reloj no está accesible.|Zegar jest nieosiągalny.|Годинник недоступний.|时钟无法访问。',
    notRunning:
        'The instance is not running. Start it to see the clocks and the values.|Die Instanz läuft nicht. Starte sie, um Uhren und Werte zu sehen.|Экземпляр не запущен. Запустите его, чтобы видеть часы и значения.|A instância não está em execução. Inicie-a para ver os relógios e os valores.|De instantie draait niet. Start deze om klokken en waarden te zien.|L’instance n’est pas démarrée. Démarrez-la pour voir les horloges et les valeurs.|L’istanza non è in esecuzione. Avviala per vedere orologi e valori.|La instancia no está en ejecución. Iníciela para ver los relojes y los valores.|Instancja nie działa. Uruchom ją, aby zobaczyć zegary i wartości.|Екземпляр не запущено. Запустіть його, щоб бачити годинники й значення.|实例未运行。请启动它以查看时钟和值。',
    saveHint:
        'Apps are transferred to the clocks when you save the settings.|Apps kommen auf die Uhren, sobald du die Einstellungen speicherst.|Приложения передаются на часы после сохранения настроек.|As aplicações são enviadas para os relógios ao guardar as definições.|Apps gaan naar de klokken zodra je de instellingen opslaat.|Les applications sont envoyées aux horloges lorsque vous enregistrez les paramètres.|Le app arrivano sugli orologi quando salvi le impostazioni.|Las aplicaciones se envían a los relojes al guardar la configuración.|Aplikacje trafiają na zegary po zapisaniu ustawień.|Застосунки передаються на годинники після збереження налаштувань.|保存设置后，应用会传输到时钟。',
    up: 'up|nach oben|вверх|para cima|omhoog|vers le haut|su|arriba|w górę|вгору|上移',
    down: 'down|nach unten|вниз|para baixo|omlaag|vers le bas|giù|abajo|w dół|вниз|下移',
    templates:
        'What should the app show?|Was soll die App zeigen?|Что должно показывать приложение?|O que deve a aplicação mostrar?|Wat moet de app tonen?|Que doit afficher l’application ?|Cosa deve mostrare l’app?|¿Qué debe mostrar la aplicación?|Co ma pokazywać aplikacja?|Що має показувати застосунок?|应用应显示什么？',
    cancel: 'Cancel|Abbrechen|Отмена|Cancelar|Annuleren|Annuler|Annulla|Cancelar|Anuluj|Скасувати|取消',
    back: 'Back|Zurück|Назад|Voltar|Terug|Retour|Indietro|Atrás|Wstecz|Назад|返回',
    undo: 'Undo|Rückgängig|Отменить|Desfazer|Ongedaan maken|Annuler l’action|Annulla modifica|Deshacer|Cofnij|Скасувати дію|撤销',
    t_clock:
        'Own clock|Eigene Uhr|Свои часы|Relógio próprio|Eigen klok|Horloge personnalisée|Orologio personale|Reloj propio|Własny zegar|Власний годинник|自定义时钟',
    t_clock_d:
        'The time, below it date and your values in turn.|Uhrzeit, darunter wechseln Datum und deine Werte.|Время, под ним по очереди дата и ваши значения.|A hora e, por baixo, a data e os seus valores alternados.|De tijd, daaronder wisselen datum en je waarden.|L’heure, et dessous la date et vos valeurs en alternance.|L’ora e sotto, a rotazione, data e valori.|La hora y debajo, por turnos, la fecha y sus valores.|Czas, a pod nim na zmianę data i twoje wartości.|Час, під ним по черзі дата й ваші значення.|时间，下方轮流显示日期和您的值。',
    t_areas:
        'Several areas|Mehrere Bereiche|Несколько областей|Várias áreas|Meerdere gebieden|Plusieurs zones|Più aree|Varias zonas|Kilka obszarów|Кілька областей|多个区域',
    t_areas_d:
        'Split the display, each area shows its own contents.|Display aufteilen, jeder Bereich zeigt eigene Inhalte.|Разделите дисплей, каждая область показывает своё.|Divida o ecrã, cada área mostra os seus conteúdos.|Verdeel het scherm, elk gebied toont eigen inhoud.|Divisez l’écran, chaque zone affiche ses contenus.|Dividi il display, ogni area mostra i suoi contenuti.|Divida la pantalla, cada zona muestra sus contenidos.|Podziel ekran, każdy obszar pokazuje własne treści.|Розділіть дисплей, кожна область показує своє.|拆分显示屏，每个区域显示各自的内容。',
    t_value:
        'Show a value|Wert anzeigen|Показать значение|Mostrar um valor|Een waarde tonen|Afficher une valeur|Mostra un valore|Mostrar un valor|Pokaż wartość|Показати значення|显示一个值',
    t_value_d:
        'A number with its unit, e.g. a temperature.|Eine Zahl mit Einheit, zum Beispiel eine Temperatur.|Число с единицей, например температура.|Um número com unidade, por ex. uma temperatura.|Een getal met eenheid, bijvoorbeeld een temperatuur.|Un nombre avec son unité, par ex. une température.|Un numero con unità, ad es. una temperatura.|Un número con su unidad, p. ej. una temperatura.|Liczba z jednostką, np. temperatura.|Число з одиницею, наприклад температура.|带单位的数字，例如温度。',
    t_icon: 'Value with icon|Wert mit Symbol|Значение со значком|Valor com ícone|Waarde met pictogram|Valeur avec icône|Valore con icona|Valor con icono|Wartość z ikoną|Значення зі значком|带图标的值',
    t_icon_d:
        'A picture on the left, the value on the right.|Links ein Bild, rechts der Wert.|Слева картинка, справа значение.|Uma imagem à esquerda, o valor à direita.|Links een afbeelding, rechts de waarde.|Une image à gauche, la valeur à droite.|Un’immagine a sinistra, il valore a destra.|Una imagen a la izquierda, el valor a la derecha.|Po lewej obrazek, po prawej wartość.|Ліворуч картинка, праворуч значення.|左侧图片，右侧数值。',
    t_two: 'Two values|Zwei Werte|Два значения|Dois valores|Twee waarden|Deux valeurs|Due valori|Dos valores|Dwie wartości|Два значення|两个值',
    t_two_d:
        'Two lines, e.g. indoors and outdoors.|Zwei Zeilen, zum Beispiel innen und draußen.|Две строки, например дома и на улице.|Duas linhas, por ex. dentro e fora.|Twee regels, bijvoorbeeld binnen en buiten.|Deux lignes, par ex. intérieur et extérieur.|Due righe, ad es. dentro e fuori.|Dos líneas, p. ej. interior y exterior.|Dwie linie, np. w domu i na zewnątrz.|Два рядки, наприклад вдома й надворі.|两行，例如室内和室外。',
    t_bar: 'Bar|Balken|Полоса|Barra|Balk|Barre|Barra|Barra|Pasek|Смуга|进度条',
    t_bar_d:
        'The value and how full it is.|Der Wert und wie voll er ist.|Значение и степень заполнения.|O valor e o seu nível.|De waarde en hoe vol die is.|La valeur et son niveau.|Il valore e quanto è pieno.|El valor y su nivel.|Wartość i poziom wypełnienia.|Значення та рівень заповнення.|数值及其占比。',
    t_chart: 'Chart|Diagramm|График|Gráfico|Grafiek|Graphique|Grafico|Gráfico|Wykres|Графік|图表',
    t_chart_d:
        'The course of the last values.|Der Verlauf der letzten Werte.|Ход последних значений.|A evolução dos últimos valores.|Het verloop van de laatste waarden.|L’évolution des dernières valeurs.|L’andamento degli ultimi valori.|La evolución de los últimos valores.|Przebieg ostatnich wartości.|Перебіг останніх значень.|最近数值的变化。',
    t_script:
        'By script|Per Skript|Из скрипта|Por script|Via script|Par script|Da script|Por script|Ze skryptu|Зі скрипта|通过脚本',
    t_script_d:
        'Your script writes the text.|Dein Skript schreibt den Text.|Текст пишет ваш скрипт.|O seu script escreve o texto.|Je script schrijft de tekst.|Votre script écrit le texte.|Il tuo script scrive il testo.|Su script escribe el texto.|Twój skrypt zapisuje tekst.|Текст записує ваш скрипт.|由您的脚本写入文本。',
    t_marquee:
        'Scrolling text|Laufschrift|Бегущая строка|Texto em movimento|Lichtkrant|Texte défilant|Testo scorrevole|Texto en movimiento|Przewijany tekst|Рухомий рядок|滚动文字',
    t_marquee_d:
        'Your own text that runs across.|Ein eigener Text, der durchläuft.|Ваш текст, бегущий по дисплею.|Um texto seu que passa pelo ecrã.|Een eigen tekst die voorbijloopt.|Votre texte qui défile.|Un tuo testo che scorre.|Un texto propio que se desplaza.|Własny tekst, który się przewija.|Ваш текст, що біжить дисплеєм.|您自己的滚动文字。',
    marqueeText:
        'Good morning, have a nice day|Guten Morgen, hab einen schönen Tag|Доброе утро, хорошего дня|Bom dia, tenha um bom dia|Goedemorgen, fijne dag|Bonjour, bonne journée|Buongiorno, buona giornata|Buenos días, que tenga un buen día|Dzień dobry, miłego dnia|Доброго ранку, гарного дня|Good morning, have a nice day',
    bigClock:
        'Large clock TC002|Große Uhr TC002|Большие часы TC002|Relógio grande TC002|Grote klok TC002|Grande horloge TC002|Orologio grande TC002|Reloj grande TC002|Duży zegar TC002|Великий годинник TC002|大时钟 TC002',
    smallClock:
        'Small clock TC001|Kleine Uhr TC001|Маленькие часы TC001|Relógio pequeno TC001|Kleine klok TC001|Petite horloge TC001|Orologio piccolo TC001|Reloj pequeño TC001|Mały zegar TC001|Малий годинник TC001|小时钟 TC001',
    showOnClock:
        'Show on clock|Auf Uhr zeigen|Показать на часах|Mostrar no relógio|Op klok tonen|Afficher sur l’horloge|Mostra sull’orologio|Mostrar en el reloj|Pokaż na zegarze|Показати на годиннику|在时钟上显示',
    shown: '%s shows the app for 10 seconds.|%s zeigt die App 10 Sekunden lang.|%s показывает приложение 10 секунд.|%s mostra a aplicação durante 10 segundos.|%s toont de app 10 seconden.|%s affiche l’application pendant 10 secondes.|%s mostra l’app per 10 secondi.|%s muestra la aplicación durante 10 segundos.|%s pokazuje aplikację przez 10 sekund.|%s показує застосунок 10 секунд.|%s 将显示该应用 10 秒。',
    split: 'Split the display|Display aufteilen|Разделить дисплей|Dividir o ecrã|Scherm verdelen|Diviser l’écran|Dividi il display|Dividir la pantalla|Podziel ekran|Розділити дисплей|拆分显示屏',
    dragHint:
        'Click an area to change it and drag it to another place. The blue corner changes its size.|Klick einen Bereich an, um ihn zu ändern, und zieh ihn an eine andere Stelle. An der blauen Ecke änderst du die Größe.|Щёлкните область, чтобы изменить её, и перетащите в другое место. Синий угол меняет размер.|Clique numa área para a alterar e arraste-a para outro lugar. O canto azul muda o tamanho.|Klik op een gebied om het te wijzigen en sleep het naar een andere plek. De blauwe hoek wijzigt de grootte.|Cliquez sur une zone pour la modifier et faites-la glisser ailleurs. Le coin bleu change sa taille.|Fai clic su un’area per modificarla e trascinala altrove. L’angolo blu ne cambia la dimensione.|Haga clic en una zona para cambiarla y arrástrela a otro lugar. La esquina azul cambia el tamaño.|Kliknij obszar, aby go zmienić, i przeciągnij w inne miejsce. Niebieski róg zmienia rozmiar.|Клацніть область, щоб змінити її, і перетягніть в інше місце. Синій кут змінює розмір.|单击区域进行修改，并可拖到其他位置。蓝色角可改变大小。',
    area: 'Area %s|Bereich %s|Область %s|Área %s|Gebied %s|Zone %s|Area %s|Zona %s|Obszar %s|Область %s|区域 %s',
    addArea:
        'Add area|Bereich hinzufügen|Добавить область|Adicionar área|Gebied toevoegen|Ajouter une zone|Aggiungi area|Añadir zona|Dodaj obszar|Додати область|添加区域',
    removeArea:
        'Delete area|Bereich löschen|Удалить область|Eliminar área|Gebied verwijderen|Supprimer la zone|Elimina area|Eliminar zona|Usuń obszar|Видалити область|删除区域',
    hidden: 'hidden|ausgeblendet|скрыто|oculta|verborgen|masquée|nascosta|oculta|ukryty|приховано|已隐藏',
    showHere:
        'Show on this size|Auf dieser Größe zeigen|Показывать на этом размере|Mostrar neste tamanho|Op dit formaat tonen|Afficher pour cette taille|Mostra su questa dimensione|Mostrar en este tamaño|Pokaż na tym rozmiarze|Показувати на цьому розмірі|在此尺寸上显示',
    contents: 'Contents|Inhalte|Содержимое|Conteúdos|Inhoud|Contenus|Contenuti|Contenidos|Treści|Вміст|内容',
    contentsHint:
        'One content stays, several take turns.|Ein Inhalt bleibt stehen, mehrere wechseln sich ab.|Одно содержимое остаётся, несколько сменяются.|Um conteúdo fica, vários alternam.|Eén inhoud blijft staan, meerdere wisselen af.|Un seul contenu reste, plusieurs alternent.|Un contenuto resta fisso, più contenuti si alternano.|Un contenido se queda, varios se alternan.|Jedna treść pozostaje, kilka się zmienia.|Один вміст залишається, кілька чергуються.|单个内容保持显示，多个内容轮流显示。',
    addValue: 'Value|Wert|Значение|Valor|Waarde|Valeur|Valore|Valor|Wartość|Значення|值',
    addText:
        'Own text|Eigener Text|Свой текст|Texto próprio|Eigen tekst|Texte libre|Testo libero|Texto propio|Własny tekst|Власний текст|自定义文本',
    t_timer:
        'Alexa timer|Alexa-Timer|Таймер Alexa|Temporizador Alexa|Alexa-timer|Minuteur Alexa|Timer Alexa|Temporizador de Alexa|Minutnik Alexa|Таймер Alexa|Alexa 计时器',
    t_timer_d:
        'Time left of a running timer, appears by itself.|Restzeit eines laufenden Timers, erscheint von selbst.|Оставшееся время таймера, появляется само.|Tempo restante de um temporizador, aparece sozinho.|Resterende tijd van een timer, verschijnt vanzelf.|Temps restant d’un minuteur, apparaît tout seul.|Tempo rimanente di un timer, appare da solo.|Tiempo restante de un temporizador, aparece solo.|Pozostały czas minutnika, pojawia się sam.|Час, що лишився, з’являється сам.|正在运行的计时器的剩余时间，自动出现。',
    addTimer: 'Timer|Timer|Таймер|Temporizador|Timer|Minuteur|Timer|Temporizador|Minutnik|Таймер|计时器',
    tt_left:
        'Time left|Restzeit|Осталось|Tempo restante|Resterende tijd|Temps restant|Tempo rimanente|Tiempo restante|Pozostały czas|Залишилось|剩余时间',
    tt_name:
        'Name of the timer|Name des Timers|Название таймера|Nome do temporizador|Naam van de timer|Nom du minuteur|Nome del timer|Nombre del temporizador|Nazwa minutnika|Назва таймера|计时器名称',
    tt_end: 'Time when it ends|Uhrzeit des Endes|Время окончания|Hora do fim|Eindtijd|Heure de fin|Ora di fine|Hora de fin|Godzina zakończenia|Час завершення|结束时刻',
    timerStyle:
        'Show the time left as|Restzeit darstellen als|Показывать остаток как|Mostrar o tempo restante como|Resterende tijd tonen als|Afficher le temps restant en|Mostra il tempo rimanente come|Mostrar el tiempo restante como|Pokaż pozostały czas jako|Показувати залишок як|剩余时间显示为',
    ts_bar: 'Large bar in the background|Großer Balken im Hintergrund|Большая полоса на фоне|Barra grande no fundo|Grote balk op de achtergrond|Grande barre en arrière-plan|Barra grande sullo sfondo|Barra grande de fondo|Duży pasek w tle|Велика смуга на тлі|背景大进度条',
    ts_frame:
        'Frame, one color|Rahmen einfarbig|Рамка одного цвета|Moldura de uma cor|Kader in één kleur|Cadre d’une couleur|Cornice a tinta unita|Marco de un color|Ramka jednokolorowa|Рамка одного кольору|单色边框',
    ts_rainbow:
        'Frame, rainbow|Rahmen Regenbogen|Рамка-радуга|Moldura arco-íris|Kader regenboog|Cadre arc-en-ciel|Cornice arcobaleno|Marco arcoíris|Ramka tęczowa|Рамка-веселка|彩虹边框',
    ts_none:
        'Numbers only|Nur die Zeit|Только время|Só o tempo|Alleen de tijd|Seulement le temps|Solo il tempo|Solo el tiempo|Tylko czas|Лише час|仅时间',
    timerLimit:
        'Other color for the last seconds|Andere Farbe in den letzten Sekunden|Другой цвет в последние секунды|Outra cor nos últimos segundos|Andere kleur in de laatste seconden|Autre couleur les dernières secondes|Altro colore negli ultimi secondi|Otro color en los últimos segundos|Inny kolor w ostatnich sekundach|Інший колір в останні секунди|最后几秒使用其他颜色',
    timerOnly:
        'Show the app only while a timer is running|App nur zeigen, solange ein Timer läuft|Показывать только при работающем таймере|Mostrar a aplicação só com um temporizador ativo|App alleen tonen als er een timer loopt|Afficher l’application seulement si un minuteur tourne|Mostra l’app solo con un timer attivo|Mostrar la aplicación solo con un temporizador activo|Pokazuj tylko, gdy minutnik działa|Показувати лише коли таймер працює|仅在计时器运行时显示应用',
    timerHold:
        'Stay on the display until the timer ends|Dauerhaft anzeigen, bis der Timer endet|Оставаться на экране до конца таймера|Manter no ecrã até o temporizador terminar|Op het scherm blijven tot de timer eindigt|Rester affichée jusqu’à la fin du minuteur|Resta sul display fino alla fine del timer|Mantener en pantalla hasta que termine|Pozostań na ekranie do końca minutnika|Залишати на екрані до кінця таймера|一直显示直到计时结束',
    timerTurn:
        'Show several timers in turn|Mehrere Timer abwechselnd zeigen|Показывать таймеры по очереди|Alternar entre vários temporizadores|Meerdere timers afwisselend tonen|Alterner entre plusieurs minuteurs|Alterna più timer|Alternar varios temporizadores|Pokazuj minutniki na przemian|Показувати таймери по черзі|轮流显示多个计时器',
    timerEnd:
        'When a timer has ended|Wenn ein Timer abgelaufen ist|Когда таймер истёк|Quando um temporizador termina|Als een timer is afgelopen|Quand un minuteur est terminé|Quando un timer scade|Cuando termina un temporizador|Gdy minutnik się skończy|Коли таймер завершено|计时结束时',
    te_message:
        'Message on the clock|Meldung auf der Uhr|Сообщение на часах|Mensagem no relógio|Melding op de klok|Message sur l’horloge|Messaggio sull’orologio|Mensaje en el reloj|Komunikat na zegarze|Повідомлення на годиннику|在时钟上显示消息',
    te_sound:
        'Message with sound|Meldung mit Ton|Сообщение со звуком|Mensagem com som|Melding met geluid|Message avec son|Messaggio con suono|Mensaje con sonido|Komunikat z dźwiękiem|Повідомлення зі звуком|带声音的消息',
    te_none: 'Nothing|Nichts|Ничего|Nada|Niets|Rien|Niente|Nada|Nic|Нічого|无',
    echos: 'Echo devices|Echo-Geräte|Устройства Echo|Dispositivos Echo|Echo-apparaten|Appareils Echo|Dispositivi Echo|Dispositivos Echo|Urządzenia Echo|Пристрої Echo|Echo 设备',
    all: 'all|alle|все|todos|alle|tous|tutti|todos|wszystkie|усі|全部',
    timerSample:
        'No timer is running, the preview shows an example.|Es läuft kein Timer, die Vorschau zeigt ein Beispiel.|Таймер не запущен, показан пример.|Nenhum temporizador ativo, a pré-visualização mostra um exemplo.|Er loopt geen timer, het voorbeeld is fictief.|Aucun minuteur en cours, l’aperçu montre un exemple.|Nessun timer attivo, l’anteprima mostra un esempio.|No hay ningún temporizador activo, se muestra un ejemplo.|Żaden minutnik nie działa, podgląd pokazuje przykład.|Таймер не працює, показано приклад.|没有正在运行的计时器，预览显示示例。',
    noAlexa:
        'No Echo found. The timers come from the adapter alexa2.|Kein Echo gefunden. Die Timer kommen vom Adapter alexa2.|Echo не найден. Таймеры берутся из адаптера alexa2.|Nenhum Echo encontrado. Os temporizadores vêm do adaptador alexa2.|Geen Echo gevonden. De timers komen van de adapter alexa2.|Aucun Echo trouvé. Les minuteurs viennent de l’adaptateur alexa2.|Nessun Echo trovato. I timer arrivano dall’adattatore alexa2.|No se encontró ningún Echo. Los temporizadores vienen del adaptador alexa2.|Nie znaleziono Echo. Minutniki pochodzą z adaptera alexa2.|Echo не знайдено. Таймери надходять з адаптера alexa2.|未找到 Echo。计时器来自 alexa2 适配器。',
    addTime: 'Time|Uhrzeit|Время|Hora|Tijd|Heure|Ora|Hora|Czas|Час|时间',
    addDate: 'Date|Datum|Дата|Data|Datum|Date|Data|Fecha|Data|Дата|日期',
    addWeekday:
        'Weekday|Wochentag|День недели|Dia da semana|Weekdag|Jour|Giorno|Día de la semana|Dzień tygodnia|День тижня|星期',
    addInput:
        'From a script|Aus Skript|Из скрипта|De um script|Uit script|Depuis un script|Da uno script|Desde un script|Ze skryptu|Зі скрипта|来自脚本',
    add: 'Add|Hinzufügen|Добавить|Adicionar|Toevoegen|Ajouter|Aggiungi|Añadir|Dodaj|Додати|添加',
    remove: 'Remove|Entfernen|Удалить|Remover|Verwijderen|Retirer|Rimuovi|Quitar|Usuń|Вилучити|移除',
    interval:
        'Next content after (seconds)|Nächster Inhalt nach (Sekunden)|Следующее через (секунды)|Conteúdo seguinte após (segundos)|Volgende inhoud na (seconden)|Contenu suivant après (secondes)|Contenuto successivo dopo (secondi)|Siguiente contenido tras (segundos)|Następna treść po (sekundy)|Наступний вміст через (секунди)|多少秒后切换内容',
    align: 'Position|Position|Положение|Posição|Positie|Position|Posizione|Posición|Pozycja|Розташування|位置',
    start: 'Left|Links|Слева|Esquerda|Links|Gauche|Sinistra|Izquierda|Lewo|Ліворуч|左',
    center: 'Center|Mitte|По центру|Centro|Midden|Centre|Centro|Centro|Środek|По центру|中',
    end: 'Right|Rechts|Справа|Direita|Rechts|Droite|Destra|Derecha|Prawo|Праворуч|右',
    k_text: 'Text|Text|Текст|Texto|Tekst|Texte|Testo|Texto|Tekst|Текст|文本',
    k_iconText:
        'Icon and text|Symbol und Text|Значок и текст|Ícone e texto|Pictogram en tekst|Icône et texte|Icona e testo|Icono y texto|Ikona i tekst|Значок і текст|图标和文本',
    k_icon: 'Icon only|Nur Symbol|Только значок|Só ícone|Alleen pictogram|Icône seule|Solo icona|Solo icono|Tylko ikona|Лише значок|仅图标',
    k_progress: 'Bar|Balken|Полоса|Barra|Balk|Barre|Barra|Barra|Pasek|Смуга|进度条',
    k_chart: 'Chart|Diagramm|График|Gráfico|Grafiek|Graphique|Grafico|Gráfico|Wykres|Графік|图表',
    kind: 'Display as|Darstellung|Вид|Apresentação|Weergave|Affichage|Aspetto|Presentación|Wygląd|Вигляд|显示方式',
    color: 'Color|Farbe|Цвет|Cor|Kleur|Couleur|Colore|Color|Kolor|Колір|颜色',
    icon: 'Icon on the clock|Symbol auf der Uhr|Значок на часах|Ícone no relógio|Pictogram op de klok|Icône de l’horloge|Icona sull’orologio|Icono del reloj|Ikona na zegarze|Значок на годиннику|时钟上的图标',
    scroll: 'Scrolling|Laufschrift|Прокрутка|Deslocamento|Lichtkrant|Défilement|Scorrimento|Desplazamiento|Przewijanie|Прокручування|滚动',
    s_auto: 'Scrolls automatically|Läuft automatisch|Бежит автоматически|Move-se automaticamente|Loopt automatisch|Défile automatiquement|Scorre automaticamente|Se mueve automáticamente|Przewija się automatycznie|Біжить автоматично|自动滚动',
    s_always:
        'Always scrolls|Läuft immer|Всегда бежит|Sempre em movimento|Loopt altijd|Défile toujours|Scorre sempre|Siempre se mueve|Zawsze się przewija|Завжди біжить|始终滚动',
    s_never:
        'Never scrolls|Läuft nie|Никогда не бежит|Nunca se move|Loopt nooit|Ne défile jamais|Non scorre mai|Nunca se mueve|Nigdy się nie przewija|Ніколи не біжить|从不滚动',
    speed: 'Speed|Tempo|Скорость|Velocidade|Snelheid|Vitesse|Velocità|Velocidad|Szybkość|Швидкість|速度',
    v_slow: 'Slow|Langsam|Медленно|Lento|Langzaam|Lente|Lento|Lento|Wolno|Повільно|慢',
    v_normal:
        'Normal speed|Normales Tempo|Обычная скорость|Velocidade normal|Normale snelheid|Vitesse normale|Velocità normale|Velocidad normal|Normalna szybkość|Звичайна швидкість|正常速度',
    v_fast: 'Fast|Schnell|Быстро|Rápido|Snel|Rapide|Veloce|Rápido|Szybko|Швидко|快',
    before: 'Text before|Text davor|Текст перед|Texto antes|Tekst ervoor|Texte avant|Testo prima|Texto antes|Tekst przed|Текст перед|前置文本',
    after: 'Text after|Text danach|Текст после|Texto depois|Tekst erna|Texte après|Testo dopo|Texto después|Tekst po|Текст після|后置文本',
    unit: 'Show unit|Einheit zeigen|Показывать единицу|Mostrar unidade|Eenheid tonen|Afficher l’unité|Mostra unità|Mostrar unidad|Pokaż jednostkę|Показувати одиницю|显示单位',
    decimals:
        'Decimals|Nachkommastellen|Знаков после запятой|Casas decimais|Decimalen|Décimales|Decimali|Decimales|Miejsca po przecinku|Знаків після коми|小数位数',
    maxAge: 'Show "--" if there is no new value for (minutes, empty = never)|„--“ zeigen, wenn kein neuer Wert kommt seit (Minuten, leer = nie)|Показывать «--», если нет нового значения (минуты, пусто = никогда)|Mostrar "--" se não houver novo valor há (minutos, vazio = nunca)|"--" tonen zonder nieuwe waarde sinds (minuten, leeg = nooit)|Afficher « -- » sans nouvelle valeur depuis (minutes, vide = jamais)|Mostra "--" senza nuovi valori da (minuti, vuoto = mai)|Mostrar "--" sin valor nuevo desde hace (minutos, vacío = nunca)|Pokaż „--”, gdy brak nowej wartości od (minuty, puste = nigdy)|Показувати «--», якщо немає нового значення (хвилини, порожньо = ніколи)|无新值时显示“--”（分钟，留空 = 从不）',
    asIs: 'as delivered|wie geliefert|как есть|como recebido|zoals geleverd|tel quel|come ricevuto|tal cual|bez zmian|як є|按原样',
    thresholds:
        'Change color by value|Farbe je nach Wert wechseln|Цвет по значению|Mudar a cor conforme o valor|Kleur wisselen op waarde|Couleur selon la valeur|Cambia colore in base al valore|Cambiar color según el valor|Zmieniaj kolor według wartości|Змінювати колір за значенням|根据数值改变颜色',
    below: 'Below|Unter|Ниже|Abaixo de|Onder|En dessous de|Sotto|Por debajo de|Poniżej|Нижче|低于',
    above: 'Above|Über|Выше|Acima de|Boven|Au-dessus de|Sopra|Por encima de|Powyżej|Вище|高于',
    range: 'Bar from / to|Balken von / bis|Полоса от / до|Barra de / até|Balk van / tot|Barre de / à|Barra da / a|Barra de / a|Pasek od / do|Смуга від / до|进度条起止',
    partSize: 'Size|Größe|Размер|Tamanho|Grootte|Taille|Dimensione|Tamaño|Rozmiar|Розмір|大小',
    ps_same:
        'Like the value|Wie der Wert|Как значение|Como o valor|Zoals de waarde|Comme la valeur|Come il valore|Como el valor|Jak wartość|Як значення|与值相同',
    ownColor:
        'Own color|Eigene Farbe|Свой цвет|Cor própria|Eigen kleur|Couleur propre|Colore proprio|Color propio|Własny kolor|Власний колір|自定义颜色',
    tryOut: 'Try out: %s|Ausprobieren: %s|Проба: %s|Experimentar: %s|Uitproberen: %s|Essayer : %s|Prova: %s|Probar: %s|Wypróbuj: %s|Спробувати: %s|试用：%s',
    devices:
        'On which clocks?|Auf welchen Uhren?|На каких часах?|Em que relógios?|Op welke klokken?|Sur quelles horloges ?|Su quali orologi?|¿En qué relojes?|Na których zegarach?|На яких годинниках?|在哪些时钟上？',
    advanced:
        'Advanced|Erweitert|Дополнительно|Avançado|Geavanceerd|Avancé|Avanzate|Avanzado|Zaawansowane|Додатково|高级',
    duration:
        'Display time in seconds (0 = default of the clock)|Anzeigedauer in Sekunden (0 = Vorgabe der Uhr)|Время показа в секундах (0 = по умолчанию)|Tempo de exibição em segundos (0 = predefinição do relógio)|Weergavetijd in seconden (0 = standaard van de klok)|Durée d’affichage en secondes (0 = réglage de l’horloge)|Durata in secondi (0 = predefinita dell’orologio)|Tiempo en segundos (0 = valor del reloj)|Czas wyświetlania w sekundach (0 = domyślny zegara)|Час показу в секундах (0 = типовий)|显示时间（秒，0 = 时钟默认值）',
    background:
        'Background color|Hintergrundfarbe|Цвет фона|Cor de fundo|Achtergrondkleur|Couleur de fond|Colore di sfondo|Color de fondo|Kolor tła|Колір тла|背景颜色',
    removeApp:
        'Delete app|App löschen|Удалить приложение|Eliminar aplicação|App verwijderen|Supprimer l’application|Elimina app|Eliminar aplicación|Usuń aplikację|Видалити застосунок|删除应用',
    reallyRemove:
        'Really delete?|Wirklich löschen?|Точно удалить?|Eliminar mesmo?|Echt verwijderen?|Vraiment supprimer ?|Eliminare davvero?|¿Eliminar de verdad?|Na pewno usunąć?|Справді видалити?|确定删除？',
    name: 'Name of the app|Name der App|Название приложения|Nome da aplicação|Naam van de app|Nom de l’application|Nome dell’app|Nombre de la aplicación|Nazwa aplikacji|Назва застосунку|应用名称',
    pickValue:
        'Which value?|Welcher Wert?|Какое значение?|Que valor?|Welke waarde?|Quelle valeur ?|Quale valore?|¿Qué valor?|Która wartość?|Яке значення?|哪个值？',
    pickSecond:
        'Which second value?|Welcher zweite Wert?|Какое второе значение?|Que segundo valor?|Welke tweede waarde?|Quelle deuxième valeur ?|Quale secondo valore?|¿Qué segundo valor?|Która druga wartość?|Яке друге значення?|第二个值是哪个？',
    state: 'State|Datenpunkt|Состояние|Estado|Datapunt|État|Stato|Estado|Stan|Стан|数据点',
    change: 'change|ändern|изменить|alterar|wijzigen|modifier|cambia|cambiar|zmień|змінити|更改',
    scriptHint:
        'Your script writes to %s (available after saving).|Dein Skript schreibt in %s (nach dem Speichern vorhanden).|Ваш скрипт пишет в %s (доступно после сохранения).|O seu script escreve em %s (disponível após guardar).|Je script schrijft naar %s (beschikbaar na opslaan).|Votre script écrit dans %s (disponible après enregistrement).|Il tuo script scrive in %s (disponibile dopo il salvataggio).|Su script escribe en %s (disponible tras guardar).|Twój skrypt zapisuje do %s (dostępne po zapisaniu).|Ваш скрипт пише в %s (доступно після збереження).|您的脚本写入 %s（保存后可用）。',
    noHistory:
        'This value is not recorded. Switch on a history adapter for it (e.g. history or sql).|Dieser Wert wird nicht aufgezeichnet. Schalte dafür einen Verlaufs-Adapter ein (z. B. history oder sql).|Это значение не записывается. Включите для него адаптер истории (например history или sql).|Este valor não é registado. Ative um adaptador de histórico (por ex. history ou sql).|Deze waarde wordt niet vastgelegd. Schakel een history-adapter in (bijv. history of sql).|Cette valeur n’est pas enregistrée. Activez un adaptateur d’historique (par ex. history ou sql).|Questo valore non viene registrato. Attiva un adattatore di cronologia (ad es. history o sql).|Este valor no se registra. Active un adaptador de historial (p. ej. history o sql).|Ta wartość nie jest zapisywana. Włącz adapter historii (np. history lub sql).|Це значення не записується. Увімкніть адаптер історії (наприклад history або sql).|该值未被记录。请为其启用历史适配器（如 history 或 sql）。',
    clockHint:
        'Switch off the built-in app “Time” in the list of the clock if this app should replace it. If ioBroker fails, the clock shows the time by itself.|Soll diese App die eingebaute Uhrzeit ersetzen, schalte „Time“ in der Liste der Uhr aus. Fällt ioBroker aus, zeigt die Uhr die Uhrzeit von selbst.|Если это приложение должно заменить встроенное «Time», отключите его в списке часов. При сбое ioBroker часы сами покажут время.|Se esta aplicação deve substituir a hora integrada, desative «Time» na lista do relógio. Se o ioBroker falhar, o relógio mostra a hora sozinho.|Moet deze app de ingebouwde tijd vervangen, schakel dan “Time” uit in de lijst van de klok. Valt ioBroker uit, dan toont de klok zelf de tijd.|Pour remplacer l’heure intégrée, désactivez « Time » dans la liste de l’horloge. Si ioBroker tombe en panne, l’horloge affiche l’heure elle-même.|Se questa app deve sostituire l’ora integrata, disattiva “Time” nell’elenco dell’orologio. Se ioBroker si ferma, l’orologio mostra l’ora da solo.|Si esta aplicación debe sustituir la hora integrada, desactive «Time» en la lista del reloj. Si ioBroker falla, el reloj muestra la hora por sí mismo.|Jeśli ta aplikacja ma zastąpić wbudowany czas, wyłącz „Time” na liście zegara. Gdy ioBroker przestanie działać, zegar sam pokaże czas.|Якщо цей застосунок має замінити вбудований час, вимкніть «Time» у списку годинника. Якщо ioBroker не працює, годинник сам покаже час.|如果此应用要替代内置时间，请在时钟列表中关闭“Time”。ioBroker 停止时，时钟会自行显示时间。',
    w_low: 'Area %s is too low for text. Make it larger or choose a bar.|Bereich %s ist zu niedrig für Text. Zieh ihn größer oder wähl einen Balken.|Область %s слишком низкая для текста. Увеличьте её или выберите полосу.|A área %s é demasiado baixa para texto. Aumente-a ou escolha uma barra.|Gebied %s is te laag voor tekst. Maak het groter of kies een balk.|La zone %s est trop basse pour du texte. Agrandissez-la ou choisissez une barre.|L’area %s è troppo bassa per il testo. Ingrandiscila o scegli una barra.|La zona %s es demasiado baja para texto. Agrándela o elija una barra.|Obszar %s jest za niski na tekst. Powiększ go lub wybierz pasek.|Область %s занизька для тексту. Збільште її або виберіть смугу.|区域 %s 太低，无法显示文本。请放大或选择进度条。',
    w_icon: 'Area %s is too small for an icon with text, the icon is left out.|Bereich %s ist zu klein für Symbol und Text, das Symbol entfällt.|Область %s слишком мала для значка с текстом, значок не показывается.|A área %s é pequena demais para ícone e texto, o ícone é omitido.|Gebied %s is te klein voor pictogram en tekst, het pictogram vervalt.|La zone %s est trop petite pour une icône avec texte, l’icône est omise.|L’area %s è troppo piccola per icona e testo, l’icona viene omessa.|La zona %s es demasiado pequeña para icono y texto, se omite el icono.|Obszar %s jest za mały na ikonę z tekstem, ikona zostanie pominięta.|Область %s замала для значка з текстом, значок не показується.|区域 %s 太小，无法同时显示图标和文本，图标将被省略。',
    w_noIcon:
        'Choose an icon for area %s.|Wähl ein Symbol für Bereich %s.|Выберите значок для области %s.|Escolha um ícone para a área %s.|Kies een pictogram voor gebied %s.|Choisissez une icône pour la zone %s.|Scegli un’icona per l’area %s.|Elija un icono para la zona %s.|Wybierz ikonę dla obszaru %s.|Виберіть значок для області %s.|请为区域 %s 选择图标。',
    w_cut: '“%s” is too long for area %s and is cut off.|„%s“ ist zu lang für Bereich %s und wird abgeschnitten.|«%s» не помещается в область %s и обрезается.|«%s» é longo demais para a área %s e é cortado.|“%s” is te lang voor gebied %s en wordt afgekapt.|« %s » est trop long pour la zone %s et est coupé.|“%s” è troppo lungo per l’area %s e viene tagliato.|«%s» es demasiado largo para la zona %s y se corta.|„%s” jest za długie dla obszaru %s i zostanie obcięte.|«%s» задовге для області %s і обрізається.|“%s”对区域 %s 来说太长，将被截断。',
    w_char: 'The font of the clock has no character “%s”.|Das Zeichen „%s“ gibt es in der Schrift der Uhr nicht.|В шрифте часов нет символа «%s».|A fonte do relógio não tem o carácter «%s».|Het lettertype van de klok kent het teken “%s” niet.|La police de l’horloge n’a pas le caractère « %s ».|Il carattere “%s” non esiste nel font dell’orologio.|La fuente del reloj no tiene el carácter «%s».|Czcionka zegara nie ma znaku „%s”.|У шрифті годинника немає символу «%s».|时钟字体中没有字符“%s”。',
    t_sheet:
        'Clock with calendar|Uhr mit Kalender|Часы с календарём|Relógio com calendário|Klok met kalender|Horloge avec calendrier|Orologio con calendario|Reloj con calendario|Zegar z kalendarzem|Годинник із календарем|带日历的时钟',
    t_sheet_d:
        'Calendar sheet, time and the days of the week.|Kalenderblatt, Uhrzeit und Wochentagsleiste.|Листок календаря, время и дни недели.|Folha de calendário, hora e dias da semana.|Kalenderblad, tijd en weekdagen.|Feuille de calendrier, heure et jours de la semaine.|Foglio di calendario, ora e giorni della settimana.|Hoja de calendario, hora y días de la semana.|Kartka z kalendarza, czas i dni tygodnia.|Аркуш календаря, час і дні тижня.|日历页、时间和星期。',
    k_seconds:
        'Bar of the seconds|Sekundenbalken|Полоса секунд|Barra dos segundos|Secondenbalk|Barre des secondes|Barra dei secondi|Barra de segundos|Pasek sekund|Смуга секунд|秒数条',
    k_binary:
        'Binary clock|Binäruhr|Двоичные часы|Relógio binário|Binaire klok|Horloge binaire|Orologio binario|Reloj binario|Zegar binarny|Двійковий годинник|二进制时钟',
    k_sheet:
        'Calendar sheet|Kalenderblatt|Листок календаря|Folha de calendário|Kalenderblad|Feuille de calendrier|Foglio di calendario|Hoja de calendario|Kartka z kalendarza|Аркуш календаря|日历页',
    k_month:
        'Month at a glance|Monatsübersicht|Обзор месяца|Vista do mês|Maandoverzicht|Vue du mois|Vista del mese|Vista del mes|Widok miesiąca|Огляд місяця|月视图',
    k_week: 'Days of the week|Wochentagsleiste|Дни недели|Dias da semana|Weekdagen|Jours de la semaine|Giorni della settimana|Días de la semana|Dni tygodnia|Дні тижня|星期条',
    format: 'Format and colors|Format und Farben|Формат и цвета|Formato e cores|Formaat en kleuren|Format et couleurs|Formato e colori|Formato y colores|Format i kolory|Формат і кольори|格式和颜色',
    withSeconds: 'Seconds|Sekunden|Секунды|Segundos|Seconden|Secondes|Secondi|Segundos|Sekundy|Секунди|秒',
    secondsSize:
        'Size of the seconds|Größe der Sekunden|Размер секунд|Tamanho dos segundos|Grootte van de seconden|Taille des secondes|Dimensione dei secondi|Tamaño de los segundos|Rozmiar sekund|Розмір секунд|秒的大小',
    ss_same:
        'Like the other digits|Wie die übrigen Ziffern|Как остальные цифры|Como os outros dígitos|Zoals de andere cijfers|Comme les autres chiffres|Come le altre cifre|Como las demás cifras|Jak pozostałe cyfry|Як інші цифри|与其他数字相同',
    ss_bottom:
        'Small, at the bottom|Klein, unten|Маленькие, внизу|Pequenos, em baixo|Klein, onderaan|Petites, en bas|Piccoli, in basso|Pequeños, abajo|Małe, na dole|Малі, внизу|小，靠下',
    ss_top: 'Small, at the top|Klein, oben|Маленькие, вверху|Pequenos, em cima|Klein, bovenaan|Petites, en haut|Piccoli, in alto|Pequeños, arriba|Małe, u góry|Малі, вгорі|小，靠上',
    colonMode:
        'Colon|Doppelpunkt|Двоеточие|Dois pontos|Dubbele punt|Deux-points|Due punti|Dos puntos|Dwukropek|Двокрапка|冒号',
    cm_steady: 'does not blink|steht still|не мигает|fixos|knippert niet|fixe|fissi|fijos|nie miga|не блимає|不闪烁',
    cm_fade:
        'fades softly (TC002)|blendet weich (TC002)|плавно гаснет (TC002)|esbatem-se suavemente (TC002)|vervaagt zacht (TC002)|s’estompe en douceur (TC002)|sfumano dolcemente (TC002)|se atenúan suavemente (TC002)|łagodnie gaśnie (TC002)|плавно згасає (TC002)|柔和淡入淡出 (TC002)',
    cm_blink: 'blinks|blinkt|мигает|a piscar|knippert|clignote|lampeggiano|parpadean|miga|блимає|闪烁',
    leadingZero:
        'Hour with two digits|Stunde zweistellig|Час двумя цифрами|Hora com dois dígitos|Uur met twee cijfers|Heure à deux chiffres|Ora a due cifre|Hora con dos cifras|Godzina dwucyfrowa|Година двома цифрами|小时显示两位数',
    hour12: '12-hour clock|12-Stunden-Uhr|12-часовой формат|Relógio de 12 horas|12-uursklok|Format 12 heures|Formato 12 ore|Formato de 12 horas|Zegar 12-godzinny|12-годинний формат|12 小时制',
    ampm: 'Show AM / PM|AM / PM anzeigen|Показывать AM / PM|Mostrar AM / PM|AM / PM tonen|Afficher AM / PM|Mostra AM / PM|Mostrar AM / PM|Pokaż AM / PM|Показувати AM / PM|显示 AM / PM',
    dateOrder: 'Order|Reihenfolge|Порядок|Ordem|Volgorde|Ordre|Ordine|Orden|Kolejność|Порядок|顺序',
    o_d: 'Day|Tag|День|Dia|Dag|Jour|Giorno|Día|Dzień|День|日',
    o_m: 'Month|Monat|Месяц|Mês|Maand|Mois|Mese|Mes|Miesiąc|Місяць|月',
    o_y: 'Year|Jahr|Год|Ano|Jaar|Année|Anno|Año|Rok|Рік|年',
    y_none: 'Not shown|Nicht anzeigen|Не показывать|Não mostrar|Niet tonen|Masquée|Non mostrare|No mostrar|Nie pokazuj|Не показувати|不显示',
    dateSeparator:
        'Separator|Trennzeichen|Разделитель|Separador|Scheidingsteken|Séparateur|Separatore|Separador|Separator|Роздільник|分隔符',
    monthNames:
        'Name of the month|Monat als Name|Название месяца|Nome do mês|Naam van de maand|Nom du mois|Nome del mese|Nombre del mes|Nazwa miesiąca|Назва місяця|月份名称',
    withWeekday:
        'Weekday in front|Wochentag davor|День недели впереди|Dia da semana antes|Weekdag ervoor|Jour de la semaine devant|Giorno della settimana prima|Día de la semana delante|Dzień tygodnia z przodu|День тижня попереду|前面显示星期',
    shortName:
        'Short name|Kurzer Name|Краткое название|Nome curto|Korte naam|Nom court|Nome breve|Nombre corto|Krótka nazwa|Коротка назва|简称',
    weekStart:
        'Week starts on|Woche beginnt am|Неделя начинается с|A semana começa em|Week begint op|La semaine commence le|La settimana inizia di|La semana empieza el|Tydzień zaczyna się w|Тиждень починається з|每周开始于',
    monday: 'Monday|Montag|Понедельник|Segunda-feira|Maandag|Lundi|Lunedì|Lunes|Poniedziałek|Понеділок|星期一',
    sunday: 'Sunday|Sonntag|Воскресенье|Domingo|Zondag|Dimanche|Domenica|Domingo|Niedziela|Неділя|星期日',
    sheetHead:
        'At the top of the sheet|Oben auf dem Blatt|Вверху листка|No topo da folha|Boven op het blad|En haut de la feuille|In alto sul foglio|En la parte superior|U góry kartki|Угорі аркуша|日历页顶部',
    h_month: 'Month|Monat|Месяц|Mês|Maand|Mois|Mese|Mes|Miesiąc|Місяць|月份',
    h_weekday:
        'Weekday|Wochentag|День недели|Dia da semana|Weekdag|Jour de la semaine|Giorno della settimana|Día de la semana|Dzień tygodnia|День тижня|星期',
    c_colon:
        'Colon|Doppelpunkt|Двоеточие|Dois pontos|Dubbele punt|Deux-points|Due punti|Dos puntos|Dwukropek|Двокрапка|冒号',
    c_seconds: 'Seconds|Sekunden|Секунды|Segundos|Seconden|Secondes|Secondi|Segundos|Sekundy|Секунди|秒',
    c_hours: 'Hours|Stunden|Часы|Horas|Uren|Heures|Ore|Horas|Godziny|Години|小时',
    c_minutes: 'Minutes|Minuten|Минуты|Minutos|Minuten|Minutes|Minuti|Minutos|Minuty|Хвилини|分钟',
    c_bar: 'Bar|Balken|Полоса|Barra|Balk|Barre|Barra|Barra|Pasek|Смуга|进度条',
    c_track:
        'Rest of the bar|Rest des Balkens|Остаток полосы|Resto da barra|Rest van de balk|Reste de la barre|Resto della barra|Resto de la barra|Reszta paska|Решта смуги|剩余部分',
    c_head: 'Top of the sheet|Kopf des Blatts|Верх листка|Topo da folha|Bovenkant van het blad|Haut de la feuille|Parte superiore|Parte superior|Góra kartki|Верх аркуша|页眉',
    c_day: 'Number of the day|Tageszahl|Число|Número do dia|Dagnummer|Numéro du jour|Numero del giorno|Número del día|Numer dnia|Число дня|日期数字',
    c_paper: 'Paper|Papier|Бумага|Papel|Papier|Papier|Carta|Papel|Papier|Папір|纸张',
    c_days: 'Other days|Übrige Tage|Остальные дни|Outros dias|Overige dagen|Autres jours|Altri giorni|Otros días|Pozostałe dni|Інші дні|其他日子',
    c_weekend:
        'Weekend|Wochenende|Выходные|Fim de semana|Weekend|Week-end|Fine settimana|Fin de semana|Weekend|Вихідні|周末',
    c_today: 'Today|Heute|Сегодня|Hoje|Vandaag|Aujourd’hui|Oggi|Hoy|Dzisiaj|Сьогодні|今天',
    size: 'Size of the text|Schriftgröße|Размер текста|Tamanho do texto|Tekstgrootte|Taille du texte|Dimensione del testo|Tamaño del texto|Rozmiar tekstu|Розмір тексту|文字大小',
    z_auto: 'As large as possible|So groß wie möglich|Как можно крупнее|O maior possível|Zo groot mogelijk|Aussi grand que possible|Il più grande possibile|Lo más grande posible|Możliwie największy|Якомога більший|尽可能大',
    z_small: 'Small|Klein|Маленький|Pequeno|Klein|Petite|Piccolo|Pequeño|Mały|Малий|小',
    z_bold: 'Small, wide and bold digits|Klein, Ziffern breit und fett|Мелкий, цифры широкие и жирные|Pequeno, dígitos largos e em negrito|Klein, brede en vette cijfers|Petit, chiffres larges et gras|Piccolo, cifre larghe e in grassetto|Pequeño, cifras anchas y en negrita|Mały, cyfry szerokie i pogrubione|Малий, цифри широкі й жирні|小，数字加宽加粗',
    z_medium: 'Medium|Mittel|Средний|Médio|Middel|Moyenne|Medio|Mediano|Średni|Середній|中',
    z_large: 'Large|Groß|Крупный|Grande|Groot|Grande|Grande|Grande|Duży|Великий|大',
    w_small:
        'Area %s is too small for this display.|Bereich %s ist zu klein für diese Darstellung.|Область %s слишком мала для этого вида.|A área %s é pequena demais para esta apresentação.|Gebied %s is te klein voor deze weergave.|La zone %s est trop petite pour cet affichage.|L’area %s è troppo piccola per questa visualizzazione.|La zona %s es demasiado pequeña para esta vista.|Obszar %s jest za mały dla tego widoku.|Область %s замала для цього вигляду.|区域 %s 太小，无法这样显示。',
    w_overlap:
        'Areas overlap. Move one of them or make it smaller.|Bereiche überlappen sich. Verschieb einen davon oder mach ihn kleiner.|Области перекрываются. Сдвиньте или уменьшите одну из них.|As áreas sobrepõem-se. Mova uma ou reduza-a.|Gebieden overlappen. Verplaats er een of maak het kleiner.|Des zones se chevauchent. Déplacez-en une ou réduisez-la.|Le aree si sovrappongono. Spostane una o rimpiccioliscila.|Las zonas se superponen. Mueva una o redúzcala.|Obszary nakładają się. Przesuń jeden lub go zmniejsz.|Області перекриваються. Посуньте одну або зменште.|区域重叠。请移动或缩小其中一个。',
};

/**
 * Text in the language of the system, %s replaced by the arguments
 *
 * @param lang - language of the system
 * @param key - key of the text
 * @param args - values for %s
 */
export function translate(lang: string, key: string, ...args: Array<string | number>): string {
    const entry = TEXTS[key]?.split('|');
    if (!entry) {
        return key;
    }
    const index = Math.max(LANGS.indexOf(lang as (typeof LANGS)[number]), 0);
    let i = 0;
    return (entry[index] || entry[0]).replace(/%s/g, () => String(args[i++] ?? ''));
}
