/* Языки интерфейса. Подключается до app.js. */
const LANGS = [
  { id: 'en', name: 'English' },
  { id: 'ru', name: 'Русский' }
];
const LANG_IDS = LANGS.map((l) => l.id);
const LOCALE_TAG = { en: 'en-US', ru: 'ru-RU' };

const UI_ROWS = [
  ["app.title", "Planty — plant care", "Поливайка — уход за растениями"],
  ["tagline", "all watered — all happy", "все политы — все счастливы"],
  ["swipe", "Swipe", "Свайпать"],
  ["settings", "Settings", "Настройки"],
  ["language", "Language", "Язык"],
  ["close", "Close", "Закрыть"],
  ["save", "Save", "Сохранить"],
  ["cancel", "Cancel", "Отмена"],
  ["keep", "Keep", "Оставить"],
  ["delete", "Delete", "Удалить"],
  ["edit", "Edit", "Изменить"],
  ["edited", "edited", "изм."],
  ["add", "Add", "Добавить"],
  ["done", "Watered", "Полито"],
  ["skip", "Skip", "Пропустить"],
  ["today.title", "💧 To do today", "💧 Сделать сегодня"],
  ["myPlants", "My plants", "Мои растения"],
  ["addPlant", "＋ Plant", "＋ Растение"],
  ["cal.title", "Watering calendar", "Календарь поливов"],
  ["cal.prev", "Previous month", "Предыдущий месяц"],
  ["cal.next", "Next month", "Следующий месяц"],
  ["legend", "● done, ○ planned", "● — сделано, ○ — запланировано"],
  ["day.watered", "{name} — watered ✓", "{name} — полит ✓"],
  ["day.waterLate", "{name} — check moisture today", "{name} — проверьте влажность сегодня"],
  ["day.waterPlan", "{name} — check moisture", "{name} — проверьте влажность"],
  ["day.empty", "Nothing to do — you can rest 🌤", "Дел нет — можно отдыхать 🌤"],
  ["openCard", "Open card: {name}", "Открыть карточку: {name}"],
  ["weather.title", "🌤 Weather", "🌤 Погода"],
  ["weather.out", "🌤 Weather outside", "🌤 Погода за окном"],
  ["weather.need", "Set your home coordinates — outdoor temperature and humidity are used for the watering estimate.", "Укажите координаты дома — температура и влажность на улице будут учитываться в расчёте полива."],
  ["lat", "Latitude", "Широта"],
  ["lon", "Longitude", "Долгота"],
  ["latHelp", "One number from −90 to 90, usually with 4 decimal places.", "Одно число от −90 до 90, обычно с 4 знаками после точки."],
  ["lonHelp", "How far east or west of Greenwich the home is. One number from −180 to 180, usually with 4 decimal places.", "Насколько дом восточнее или западнее Гринвича. Одно число от −180 до 180, обычно с 4 знаками после точки."],
  ["coordsSaved", "🌤 Coordinates saved", "🌤 Координаты сохранены"],
  ["editCoords", "Edit coordinates", "Изменить координаты"],
  ["weather.every", "every 30 min", "раз в 30 мин"],
  ["weather.miss", "The server could not reach {name}. Open the site on a phone or computer — the browser will request the weather itself. Coordinates: {lat}, {lon}", "Сервер не достучался до {name}. Откройте сайт с телефона или ПК — браузер запросит погоду сам. Координаты: {lat}, {lon}"],
  ["today.empty", "Everything is done — you can rest 🌤", "Все дела сделаны — можно отдыхать 🌤"],
  ["today.tomorrow", "Tomorrow: {list}", "Завтра: {list}"],
  ["water.never", "Not watered yet", "Полив ещё не отмечался"],
  ["water.due", "Check today", "Проверить сегодня"],
  ["water.tomorrow", "Check tomorrow", "Проверить завтра"],
  ["water.in", "In {time}", "Через {time}"],
  ["water.overdue", "overdue by {time}", "просрочено на {time}"],
  ["water.scheduled", "on schedule — today", "по расписанию — сегодня"],
  ["water.first", "first watering not marked", "первый полив не отмечен"],
  ["water.badge", "💧 Check moisture", "💧 Проверить влажность"],
  ["card.ok", "All good", "Всё хорошо"],
  ["every", "Every {time}", "Раз в {time}"],
  ["heart.rate", "Rating {n} of 5", "Оценка {n} из 5"],
  ["heart.feel", "Wellbeing: {n} of 5", "Самочувствие: {n} из 5"],
  ["cond.now", "now {value}{unit}", "сейчас {value}{unit}"],
  ["cond.none", "no data", "нет данных"],
  ["cond.good", "suitable", "подходит"],
  ["cond.warn", "not ideal", "не идеально"],
  ["cond.bad", "far off", "сильно не подходит"],
  ["cond.norm", "range {min}–{max}{unit}", "норма {min}–{max}{unit}"],
  ["street", "🌤 Outside", "🌤 На улице"],
  ["roomC", "In the room, °C", "В комнате, °C"],
  ["atPlant", "By the plant, %", "У растения, %"],
  ["cond.hint", "Enter indoor readings for a better estimate. If a field is empty, local weather has a small influence on the interval.", "Для более точного расчёта укажите условия в комнате. Если оставить поле пустым, погода за окном немного скорректирует интервал."],
  ["interval", "💧 Watering interval", "💧 Интервал полива"],
  ["smart", "Smart", "Умный"],
  ["manual", "Manual", "Вручную"],
  ["intervalMode", "Interval mode", "Режим интервала"],
  ["everyDays", "every", "раз в"],
  ["daysShort", "d", "дн."],
  ["smartSuggest", "Smart mode suggests checking every {time}.", "В умном режиме проверка раз в {time}."],
  ["smartCheck", "Check every {time}", "Проверяйте раз в {time}"],
  ["interval.base", "Base {time}", "Базовый интервал {time}"],
  ["interval.noSeason", "no seasonal adjustment", "без сезонной поправки"],
  ["interval.temp.manual", "room temperature", "температура в комнате"],
  ["interval.temp.weather", "outdoor temperature", "температура на улице"],
  ["interval.hum.manual", "indoor humidity", "влажность в комнате"],
  ["interval.hum.weather", "outdoor humidity", "влажность на улице"],
  ["check.dry", "Wait until the soil is completely dry before watering.", "Поливайте только после полного просыхания грунта."],
  ["check.moist", "Keep the soil slightly moist and let excess water drain away.", "Поддерживайте грунт слегка влажным и сливайте лишнюю воду."],
  ["check.surface", "Water once the top layer of soil has dried.", "Поливайте, когда подсохнет верхний слой грунта."],
  ["check.orchid", "Wait for silvery roots and nearly dry bark before watering.", "Поливайте, когда корни станут серебристыми, а кора почти высохнет."],
  ["check.rosette", "Check the water in the leaf rosette. Avoid soaking the roots.", "Проверьте воду в розетке листьев. Не заливайте корни."],
  ["check.summerBulb", "Keep the soil moist during growth. Once the leaves die back, let the bulb rest dry.", "В период роста поддерживайте грунт влажным. Когда листья отомрут, дайте луковице отдохнуть в сухом грунте."],
  ["check.winterRest", "Keep the soil almost dry during dormancy. Follow the care tips during growth.", "В период покоя держите грунт почти сухим. Во время роста следуйте рекомендациям по уходу."],
  ["check.oxalis", "Pause watering when the leaves die back. Resume when new growth appears.", "Когда листья отомрут, приостановите полив до появления новых побегов."],
  ["check.custom", "Check moisture before watering and follow the care instructions for this plant.", "Перед поливом проверьте влажность и сверьтесь с рекомендациями для этого растения."],
  ["care", "Care", "Уход"],
  ["light", "☀️ Light", "☀️ Свет"],
  ["humidity", "💦 Humidity", "💦 Влажность"],
  ["temperature", "🌡️ Temperature", "🌡️ Температура"],
  ["tips", "🌿 Tips", "🌿 Рекомендации"],
  ["nowCond", "Conditions now", "Условия сейчас"],
  ["watering", "Watering", "Полив"],
  ["lastNext", "Last watering: {last} · next check: {next}", "Последний полив: {last} · следующая проверка: {next}"],
  ["dueBang", "today", "сегодня"],
  ["waterToday", "💧 Water today", "💧 Полить сегодня"],
  ["markDate", "Mark a date", "Отметить дату"],
  ["pickDate", "Choose a date", "Выберите дату"],
  ["historyEmpty", "No history yet", "История пока пустая"],
  ["notes", "Notes", "Заметки"],
  ["notePh", "New note: repotting, fertilizer, pests…", "Новая заметка: пересадка, удобрение, вредители…"],
  ["notesEmpty", "No notes yet", "Заметок пока нет"],
  ["removeMark", "Remove mark", "Удалить отметку"],
  ["removeWater", "Remove watering {date}", "Удалить полив {date}"],
  ["askBotanist", "Ask a botanist 🌿", "Спросить ботаника 🌿"],
  ["botanistEmpty", "Ask a question — the botanist knows this plant: watering, light, repotting, disease.", "Задайте вопрос — ботаник знает всё про это растение: полив, свет, пересадку, болезни."],
  ["botanistPh", "Why are the leaves turning yellow?", "Почему желтеют листья?"],
  ["chatOff", "Chat is off: add an OpenRouter, OpenAI or Sber key in settings.", "Чат выключен: в настройках укажите ключ OpenRouter, OpenAI или Сбера."],
  ["newChat", "＋ New chat", "＋ Новый чат"],
  ["chatPick", "Choose a chat", "Выбор чата"],
  ["deletePlant", "Delete plant", "Удалить растение"],
  ["deletePlantQ", "Delete this plant?", "Удалить растение?"],
  ["deletePlantBody", "{name} will leave the collection, along with the watering history.", "{name} пропадёт из коллекции вместе с историей поливов."],
  ["deletePlantFallback", "The watering history will be lost.", "История поливов будет потеряна."],
  ["plantDeleted", "Plant deleted", "Растение удалено"],
  ["waterToast", "💧 Watering: every {time}", "💧 Поливаем раз в {time}"],
  ["futureMark", "You can’t mark a future date", "Нельзя отмечать будущим числом"],
  ["condSaved", "Conditions saved", "Условия сохранены"],
  ["plantAdded", "🌿 Plant added", "🌿 Растение добавлено"],
  ["settingsSaved", "Settings saved", "Настройки сохранены"],
  ["needModelId", "Enter your model id", "Введите id своей модели"],
  ["needKey", "Enter the API key first", "Сначала введите API-ключ"],
  ["noModels", "The provider returned no models", "Провайдер не вернул модели"],
  ["serverErr", "Server error", "Ошибка сервера"],
  ["modelsFail", "Could not load models: {detail}", "Не удалось загрузить модели: {detail}"],
  ["replyFail", "Could not get a reply: {detail}", "Не удалось получить ответ: {detail}"],
  ["newPlant", "New plant", "Новое растение"],
  ["plant", "Plant", "Растение"],
  ["inHome", "At home since", "В доме с"],
  ["inHomeBtn", "At home since: {date}", "В доме с: {date}"],
  ["name", "Name", "Название"],
  ["namePh", "What the plant is called", "Как называется растение"],
  ["otherLatin", "your own name", "своё название"],
  ["savePlant", "Save plant", "Сохранить растение"],
  ["lightTitle", "Light", "Свет"],
  ["tempTitle", "Temperature", "Температура"],
  ["minC", "min, °C", "мин, °C"],
  ["maxC", "max, °C", "макс, °C"],
  ["age.underHome", "less than a month at home", "меньше месяца в доме"],
  ["age.inHome", "{time} at home", "{time} в доме"],
  ["age.editHome", "Change the arrival date", "Изменить дату появления"],
  ["season.spring", "spring", "весна"],
  ["season.summer", "summer", "лето"],
  ["season.autumn", "autumn", "осень"],
  ["season.winter", "winter", "зима"],
  ["swipe.water", "Check moisture", "Проверьте влажность"],
  ["swipe.hint", "Swipe left to skip or right to log watering", "Влево — пропустить, вправо — отметить полив"],
  ["swipe.emptyTitle", "That’s everything for today", "На сегодня всё"],
  ["swipe.emptySub", "You can rest 🌤", "Можно отдыхать 🌤"],
  ["swipe.close", "Close swipes", "Закрыть свайпы"],
  ["profile.choose", "Choose a profile", "Выберите профиль"],
  ["profile.new", "New profile", "Новый профиль"],
  ["profile.name", "Profile name", "Имя профиля"],
  ["profile.add", "＋ Add profile", "＋ Добавить профиль"],
  ["profile.create", "Create profile", "Создать профиль"],
  ["retry", "Try again", "Повторить"],
  ["logout", "Log out", "Выйти"],
  ["tz", "Time zone", "Часовой пояс"],
  ["tzNote", "By default this is the time zone of the device running the app. The calendar and the weather depend on it.", "По умолчанию берётся пояс устройства, где запущено приложение. От него зависят календарь и погода."],
  ["onServer", "on the server", "на сервере"],
  ["weatherProv", "Weather provider", "Провайдер погоды"],
  ["llm", "LLM provider", "Провайдер LLM"],
  ["sber", "Sber (GigaChat)", "Сбер (GigaChat)"],
  ["openai", "OpenAI", "OpenAI"],
  ["fillAi", "Fill with AI", "Заполнить с ИИ"],
  ["fillAiNeed", "Set up an LLM provider in Settings.", "Настройте провайдера LLM"],
  ["fillAiTitle", "Latin name", "Латинское название"],
  ["fillAiHint", "The botanist will fill in light, humidity, temperature and care tips for this plant.", "Ботаник подставит свет, влажность, температуру и рекомендации по этому растению."],
  ["fillAiPh", "Monstera deliciosa", "Monstera deliciosa"],
  ["fillAiGo", "Fill in", "Заполнить"],
  ["fillAiDone", "Care details updated", "Уход заполнен"],
  ["sberAccess", "Sber access", "Доступ Сбера"],
  ["scope.PERS", "Personal (GIGACHAT_API_PERS)", "Физлицо (GIGACHAT_API_PERS)"],
  ["scope.B2B", "Business (GIGACHAT_API_B2B)", "Бизнес (GIGACHAT_API_B2B)"],
  ["scope.CORP", "Corporate (GIGACHAT_API_CORP)", "Корпоративный (GIGACHAT_API_CORP)"],
  ["apiKey", "API key", "API-ключ"],
  ["loadModels", "Load models", "Загрузить модели"],
  ["model", "Model", "Модель"],
  ["customModel", "Your own model", "Своя модель"],
  ["manualModel", "type it in", "ввести вручную"],
  ["modelPh", "model id", "id модели"],
  ["keySavedPh", "Key saved — type a new one to replace it", "Ключ сохранён — введите новый, чтобы заменить"],
  ["sberKeyPh", "Sber authorization key", "Ключ авторизации Сбера"],
  ["savedAs", "Saved: {id}", "Сохранено: {id}"],
  ["care.custom", "You set these care details yourself — ask the botanist if you want to refine them.", "Параметры ухода заданы вами — при необходимости уточняйте в чате с ботаником."],
  ["care.customHum", "Humidity {min}–{max} %.", "Влажность {min}–{max} %."],
  ["care.customTemp", "Temperature {min}–{max} °C.", "Температура {min}–{max} °C."],
  ["day.one", "day", "день"],
  ["day.few", "days", "дня"],
  ["day.many", "days", "дней"],
  ["day.other", "days", "дней"],
  ["year.one", "year", "год"],
  ["year.few", "years", "года"],
  ["year.many", "years", "лет"],
  ["year.other", "years", "лет"],
  ["month.one", "mo.", "мес."],
  ["month.few", "mo.", "мес."],
  ["month.many", "mo.", "мес."],
  ["month.other", "mo.", "мес."],
  ["taskword.one", "task", "дело"],
  ["taskword.few", "tasks", "дела"],
  ["taskword.many", "tasks", "дел"],
  ["taskword.other", "tasks", "дел"],
  ["err.needLogin", "Please log in", "Нужно войти"],
  ["err.profileName", "Enter a profile name with 1–32 characters", "Укажите имя профиля (1–32 символа)"],
  ["err.profileTaken", "A profile with that name already exists", "Такой профиль уже есть"],
  ["err.profileLimit", "You can create up to 3 profiles", "Можно создать не более 3 профилей"],
  ["err.profileMissing", "Profile not found", "Профиль не найден"],
  ["err.profileData", "Could not open the profile data", "Не удалось открыть данные профиля"],
  ["err.pickPlant", "Choose a plant from the catalog", "Выберите растение из каталога"],
  ["err.needHome", "An “at home since” date is required", "Нужна дата «в доме с»"],
  ["err.futureHome", "The arrival date can’t be in the future", "Дата появления не может быть в будущем"],
  ["err.pickLight", "Choose a light level from the list", "Выберите свет из списка"],
  ["err.needName", "Enter the plant’s name", "Укажите название растения"],
  ["err.needTemp", "Enter the temperature", "Укажите температуру"],
  ["err.tempOrder", "The minimum temperature can’t be higher than the maximum", "Минимальная температура не может быть выше максимальной"],
  ["err.waterDays", "The watering interval is 1 to 60 days", "Интервал полива — от 1 до 60 дней"],
  ["err.noCare", "There is no care card for this plant", "Для этого растения нет карточки ухода"],
  ["err.noPlant", "Plant not found", "Растение не найдено"],
  ["err.date", "A date is required, YYYY-MM-DD", "Нужна дата в формате ГГГГ-ММ-ДД"],
  ["err.intRange", "The interval is a whole number from 1 to 60 days", "Интервал — целое число от 1 до 60 дней"],
  ["err.coords", "Coordinates: latitude −90…90, longitude −180…180", "Нужны координаты: широта −90…90, долгота −180…180"],
  ["err.tz", "Unknown time zone", "Неизвестный часовой пояс"],
  ["err.weather", "Unknown weather source", "Неизвестный источник погоды"],
  ["err.needCoords", "Set the home coordinates first", "Сначала задайте координаты дома"],
  ["err.reading", "temp and hum must be numbers in a sensible range", "Нужны temp и hum — числа в разумных пределах"],
  ["err.futureWater", "You can’t mark a watering in the future", "Нельзя отметить полив будущим числом"],
  ["err.futureArrive", "The arrival date can’t be in the future", "Дата появления не может быть в будущем"],
  ["err.tempRange", "Temperature must be a number from −30 to 50", "Температура должна быть числом от −30 до 50"],
  ["err.humRange", "Humidity must be a number from 0 to 100", "Влажность должна быть числом от 0 до 100"],
  ["err.health", "Health is a whole number from 0 to 5", "Здоровье — целое число от 0 до 5"],
  ["err.mode", "Interval mode: smart or manual", "Режим интервала: smart или manual"],
  ["err.noteEmpty", "The note is empty", "Заметка пустая"],
  ["err.noNote", "Note not found", "Заметка не найдена"],
  ["err.needKey", "Enter the API key first", "Сначала введите API-ключ"],
  ["err.chatOff", "Chat is off: add an OpenRouter, OpenAI or Sber key in settings.", "Чат выключен: в настройках укажите ключ OpenRouter, OpenAI или Сбера."],
  ["err.aiCareOnly", "AI care is only for your own plants", "Заполнить уход можно только у своего растения"],
  ["err.needLatin", "Enter the Latin name", "Укажите латинское название"],
  ["err.aiParse", "Could not read the model reply", "Не удалось разобрать ответ модели"],
  ["err.noMessage", "There is no user message", "Нет сообщения пользователя"],
  ["err.noChat", "Chat not found", "Чат не найден"],
  ["err.noReply", "There is no message or reply", "Нет сообщения или ответа"],
  ["err.lang", "Unknown language", "Неизвестный язык"],
  ["waterMarked", "💧 Watering marked: {date}", "💧 Полив отмечен: {date}"],
  ["botanistTyping", "The botanist is typing…", "Ботаник печатает…"],
  ["wateringTitle", "Watering", "Полив"],
  ["footer", "🌿 Planty", "🌿 Поливайка"],
];

const UI = {};
LANG_IDS.forEach((id) => { UI[id] = {}; });
UI_ROWS.forEach((row) => {
  LANG_IDS.forEach((id, i) => { UI[id][row[0]] = row[i + 1]; });
});

const ERR_RU = {};
[
  ['Нужно войти', 'err.needLogin'],
  ['Укажите имя профиля (1–32 символа)', 'err.profileName'],
  ['Такой профиль уже есть', 'err.profileTaken'],
  ['Можно создать не более 3 профилей', 'err.profileLimit'],
  ['Профиль не найден', 'err.profileMissing'],
  ['Не удалось открыть данные профиля', 'err.profileData'],
  ['Выберите растение из каталога', 'err.pickPlant'],
  ['Нужна дата «в доме с»', 'err.needHome'],
  ['Дата появления не может быть в будущем', 'err.futureHome'],
  ['Выберите свет из списка', 'err.pickLight'],
  ['Укажите название растения', 'err.needName'],
  ['Укажите температуру', 'err.needTemp'],
  ['Минимальная температура не может быть выше максимальной', 'err.tempOrder'],
  ['Интервал полива — от 1 до 60 дней', 'err.waterDays'],
  ['Для этого растения нет карточки ухода', 'err.noCare'],
  ['Растение не найдено', 'err.noPlant'],
  ['Нужна дата в формате ГГГГ-ММ-ДД', 'err.date'],
  ['Интервал — целое число от 1 до 60 дней', 'err.intRange'],
  ['Нужны координаты: широта −90…90, долгота −180…180', 'err.coords'],
  ['Неизвестный часовой пояс', 'err.tz'],
  ['Неизвестный источник погоды', 'err.weather'],
  ['Сначала задайте координаты дома', 'err.needCoords'],
  ['Нужны temp и hum — числа в разумных пределах', 'err.reading'],
  ['Нельзя отметить полив будущим числом', 'err.futureWater'],
  ['Температура должна быть числом от −30 до 50', 'err.tempRange'],
  ['Влажность должна быть числом от 0 до 100', 'err.humRange'],
  ['Здоровье — целое число от 0 до 5', 'err.health'],
  ['Режим интервала: smart или manual', 'err.mode'],
  ['Заметка пустая', 'err.noteEmpty'],
  ['Заметка не найдена', 'err.noNote'],
  ['Сначала введите API-ключ', 'err.needKey'],
  ['Чат выключен: в настройках укажите ключ OpenRouter, OpenAI или Сбера.', 'err.chatOff'],
  ['Заполнить уход можно только у своего растения', 'err.aiCareOnly'],
  ['Укажите латинское название', 'err.needLatin'],
  ['Не удалось разобрать ответ модели', 'err.aiParse'],
  ['Нет сообщения пользователя', 'err.noMessage'],
  ['Чат не найден', 'err.noChat'],
  ['Нет сообщения или ответа', 'err.noReply'],
  ['Неизвестный язык', 'err.lang']
].forEach(([ru, key]) => { ERR_RU[ru] = key; });

let lang = 'ru';
try {
  const saved = localStorage.getItem('polivayka.lang');
  if (LANG_IDS.includes(saved)) lang = saved;
} catch (_) {}

function localeTag() { return LOCALE_TAG[lang] || 'ru-RU'; }

function t(key, vars) {
  const pack = UI[lang] || UI.ru;
  let s = (pack && pack[key] != null) ? pack[key]
    : (UI.en && UI.en[key] != null) ? UI.en[key]
    : (UI.ru && UI.ru[key] != null) ? UI.ru[key]
    : key;
  if (vars) {
    Object.keys(vars).forEach((k) => {
      s = s.split('{' + k + '}').join(vars[k] == null ? '' : String(vars[k]));
    });
  }
  return s;
}

function setLang(next) {
  if (!LANG_IDS.includes(next)) return;
  lang = next;
  try { localStorage.setItem('polivayka.lang', next); } catch (_) {}
  document.documentElement.lang = next;
}

function qtyWord(n, unit) {
  const rule = new Intl.PluralRules(localeTag()).select(Math.abs(Number(n) || 0));
  const direct = t(unit + '.' + rule);
  if (direct !== unit + '.' + rule) return direct;
  return t(unit + '.other');
}

function qty(n, unit) {
  return `${n} ${qtyWord(n, unit)}`;
}

function translateError(message) {
  if (!message) return t('serverErr');
  if (ERR_RU[message]) return t(ERR_RU[message]);
  const prefixes = [
    ['Не удалось загрузить модели: ', 'modelsFail'],
    ['Не удалось получить ответ: ', 'replyFail']
  ];
  for (const [prefix, key] of prefixes) {
    if (message.startsWith(prefix)) return t(key, { detail: message.slice(prefix.length) });
  }
  return message;
}

function langOptionsHtml(selected) {
  return LANGS.map((item) => `<option value="${item.id}" ${item.id === selected ? 'selected' : ''}>${item.name}</option>`).join('');
}
