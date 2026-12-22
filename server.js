const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');
const { PLANT_ART_IDS, PLANT_ACCENTS, PLANT_META, LIGHT_OPTIONS } = require('./catalogs');
const { PROVIDERS: WEATHER_PROVIDERS, fetchWeather } = require('./lib/weather');
const { OPENROUTER_MODELS, OPENAI_MODELS, GIGACHAT_MODELS, GIGACHAT_SCOPES, completeChat, listModels } = require('./lib/ai');
const { PLANT_CARE } = require('./lib/plant-care');
const { computePlant, wateringSeason } = require('./lib/watering');

// Подхватываем .env из папки проекта (переменные из окружения имеют приоритет)
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

const accounts = require('./lib/accounts');
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const als = new AsyncLocalStorage();
const sessions = accounts.loadSessions();

const TIMEZONES = [
  'Europe/Kaliningrad', 'Europe/Moscow', 'Europe/Samara', 'Asia/Yekaterinburg',
  'Asia/Omsk', 'Asia/Novosibirsk', 'Asia/Krasnoyarsk', 'Asia/Irkutsk',
  'Asia/Yakutsk', 'Asia/Vladivostok', 'Asia/Magadan', 'Asia/Kamchatka',
  'UTC', 'Europe/London', 'Europe/Berlin', 'Asia/Tbilisi', 'Asia/Almaty',
  'Asia/Tokyo', 'Asia/Shanghai', 'America/New_York', 'America/Los_Angeles'
];

function userDb() {
  return als.getStore().db;
}

function saveData() {
  accounts.writeUser(als.getStore().userId);
}

function timezoneChoices() {
  const host = accounts.serverTimeZone();
  return TIMEZONES.includes(host) ? TIMEZONES : [host, ...TIMEZONES];
}

function isTimeZone(tz) {
  if (typeof tz !== 'string' || tz.length > 64) return false;
  try {
    Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
    return true;
  } catch (_) {
    return false;
  }
}

const AI_PROVIDERS = ['openrouter', 'openai', 'gigachat'];

function llmReady(settings) {
  const ai = (settings && settings.ai) || {};
  if (ai.provider === 'gigachat') return Boolean(ai.gigachatKey);
  if (ai.provider === 'openai') return Boolean(ai.openaiKey);
  return Boolean(ai.openrouterKey);
}

function publicSettings(s) {
  const src = s || {};
  const ai = src.ai || {};
  return {
    lat: src.lat ?? null,
    lon: src.lon ?? null,
    timezone: src.timezone || accounts.serverTimeZone(),
    weatherProvider: src.weatherProvider || 'open-meteo',
    language: ['en', 'ru'].includes(src.language) ? src.language : null,
    ai: {
      provider: AI_PROVIDERS.includes(ai.provider) ? ai.provider : 'openrouter',
      openrouterModel: ai.openrouterModel || OPENROUTER_MODELS[0].id,
      openaiModel: ai.openaiModel || OPENAI_MODELS[0].id,
      gigachatModel: ai.gigachatModel || 'GigaChat-2-Pro',
      gigachatScope: ai.gigachatScope || 'GIGACHAT_API_PERS',
      hasOpenrouterKey: Boolean(ai.openrouterKey),
      hasOpenaiKey: Boolean(ai.openaiKey),
      hasGigachatKey: Boolean(ai.gigachatKey)
    }
  };
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

function setSessionCookie(res, token) {
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 3600}`);
}

function issueSession(req, res, user) {
  const previous = readCookie(req, 'sid');
  if (previous) delete sessions[previous];
  const token = crypto.randomBytes(32).toString('hex');
  sessions[token] = { userId: user.id, exp: Date.now() + 30 * 24 * 3600 * 1000 };
  accounts.saveSessions(sessions);
  setSessionCookie(res, token);
}

// ---------- Хранилище (отдельный JSON на пользователя) ----------

const seedPlants = [
  {
    id: 'zamioculcas',
    name: 'Замиокулькас',
    latin: 'Zamioculcas zamiifolia',
    accent: '#3BA55D',
    acquiredAt: '2024-03-10',
    wateringIntervalDays: 14,
    tempMin: 18, tempMax: 26, humMin: 30, humMax: 60,
    lightShort: 'Полутень и тень',
    lightFull: 'Лучше всего — яркий рассеянный свет, но спокойно растёт в полутени и даже в глубине комнаты. Прямое солнце допустимо только утреннее: полуденные лучи оставляют ожоги на глянцевых листьях.',
    humidityFull: 'К влажности воздуха нетребователен — обычные квартирные 30–60 % полностью устраивают. Опрыскивание не нужно, достаточно изредка протирать листья от пыли.',
    temperatureFull: 'Комфорт — 18–26 °C. Зимой не допускайте похолодания ниже 15 °C, держите подальше от морозных стёкол и сквозняков.',
    careTips: [
      'Поливайте только после полной просушки грунта — клубни запасают воду, перелив ведёт к гнили',
      'Горшок с дренажными отверстиями и рыхлый грунт для суккулентов',
      'Подкормка раз в месяц весной и летом половинной дозой',
      'Пересадка раз в 2–3 года, когда клубни заполнят горшок',
      'Сок ядовит — пересаживайте в перчатках, держите подальше от животных'
    ],
    intervalMode: 'smart',
    manualInterval: null,
    extra: 'Клубни запасают воду: перелив опаснее засухи. Между поливами грунт должен просохнуть полностью.',
    waterings: [],
    notes: []
  },
  {
    id: 'dracaena',
    name: 'Драцена',
    latin: 'Dracaena marginata',
    accent: '#F5A503',
    acquiredAt: '2023-11-02',
    wateringIntervalDays: 8,
    tempMin: 18, tempMax: 25, humMin: 40, humMax: 60,
    lightShort: 'Рассеянный свет',
    lightFull: 'Яркий рассеянный свет у восточного или западного окна. Пёстрым формам света нужно больше, зелёным хватает лёгкой полутени. Прямое полуденное солнце сушит и обесцвечивает листья.',
    humidityFull: 'Оптимально 40–60 %. Сухой воздух от батарей — главная причина сухих кончиков: полезно опрыскивать листья пару раз в неделю и изредка устраивать тёплый душ.',
    temperatureFull: 'Круглый год 18–25 °C. Не переносит холодных сквозняков и падения ниже 15 °C — листья опускаются и сохнут.',
    careTips: [
      'Поливайте отстоянной водой комнатной температуры — хлор и фтор сушат кончики листьев',
      'Между поливами верхние 2–3 см грунта должны просохнуть',
      'Протирайте листья влажной тканью от пыли',
      'Подкормка каждые 2 недели с весны до осени',
      'Оголившийся ствол можно обрезать — драцена даст боковые побеги'
    ],
    intervalMode: 'smart',
    manualInterval: null,
    extra: 'Кончики листьев сохнут от сухого воздуха и хлорированной воды — поливайте отстоянной.',
    waterings: [],
    notes: []
  },
  {
    id: 'ficus',
    name: 'Фикус Бенджамина',
    latin: 'Ficus benjamina',
    accent: '#FF5C39',
    acquiredAt: '2024-06-20',
    wateringIntervalDays: 6,
    tempMin: 20, tempMax: 25, humMin: 50, humMax: 70,
    lightShort: 'Много яркого света',
    lightFull: 'Самое светлое место в доме без прямого полуденного солнца — идеально у восточного окна. При нехватке света листья мельчают и осыпаются, пёстрые сорта теряют рисунок.',
    humidityFull: 'Любит 50–70 %: регулярное опрыскивание мягкой водой, раз в месяц — тёплый душ. Сухой воздух зимой — частая причина листопада.',
    temperatureFull: 'Ровные 20–25 °C без перепадов. Боится сквозняков, холодного подоконника и потока воздуха от кондиционера.',
    careTips: [
      'Выберите постоянное место — от перестановок и поворотов сбрасывает листья',
      'Поливайте умеренно после просыхания верхних 2–3 см грунта',
      'Формирующая обрезка весной делает крону гуще',
      'Подкормка каждые 2 недели в период роста',
      'Млечный сок раздражает кожу — обрезайте в перчатках'
    ],
    intervalMode: 'smart',
    manualInterval: null,
    extra: 'Не любит перестановок и сквозняков — от стресса сбрасывает листья. Найдите ему постоянное место.',
    waterings: [],
    notes: []
  },
  {
    id: 'calathea',
    name: 'Калатея Розеопикта',
    latin: 'Calathea roseopicta',
    accent: '#A96FD6',
    acquiredAt: '2025-01-15',
    wateringIntervalDays: 4,
    tempMin: 20, tempMax: 24, humMin: 60, humMax: 85,
    lightShort: 'Полутень',
    lightFull: 'Полутень или мягкий рассеянный свет северного либо восточного окна. Прямое солнце выжигает розовый узор, а глубокая тень делает окраску блёклой.',
    humidityFull: 'Тропиканка: нужно 60–85 %. Лучше всего увлажнитель воздуха или поддон с мокрым керамзитом. Опрыскивайте воздух вокруг растения, а не сами бархатистые листья.',
    temperatureFull: 'Стабильные 20–24 °C круглый год. Холодный подоконник и сквозняк заставляют листья скручиваться.',
    careTips: [
      'Полив только мягкой тёплой водой (фильтрованной или отстоянной) — от жёсткой сохнут края листьев',
      'Грунт держите равномерно чуть влажным, но без болота',
      'На ночь поднимает листья — это здоровое движение, не пугайтесь',
      'Подкормка раз в 2 недели половинной дозой весной и летом',
      'Пересадка ежегодно в рыхлый слабокислый грунт'
    ],
    intervalMode: 'smart',
    manualInterval: null,
    extra: 'Капризная: поливать только мягкой тёплой водой. На ночь поднимает листья — это норма.',
    waterings: [],
    notes: []
  },
  {
    id: 'anthurium',
    name: 'Антуриум Люксурианс',
    latin: 'Anthurium luxurians',
    accent: '#3E8EDE',
    acquiredAt: '2025-04-05',
    wateringIntervalDays: 6,
    tempMin: 22, tempMax: 27, humMin: 60, humMax: 85,
    lightShort: 'Яркий рассеянный',
    lightFull: 'Яркий рассеянный свет без прямых лучей — под солнцем фактурные «стёганые» листья тускнеют и получают ожоги. Зимой полезна досветка фитолампой.',
    humidityFull: 'Требует 70 % и выше, как в тропическом лесу — увлажнитель воздуха почти обязателен. Регулярно опрыскивайте воздух рядом и протирайте листья.',
    temperatureFull: 'Тепло круглый год: 22–27 °C, зимой не ниже 18 °C. Резкое похолодание и сквозняки останавливают рост.',
    careTips: [
      'Грунт очень рыхлый и воздушный (кора, перлит, торф) — корням нужен воздух',
      'Поливайте после просыхания верхнего слоя, без застоя воды в поддоне',
      'Раз в месяц устраивайте тёплый душ — имитацию тропического ливня',
      'Подкормка раз в 2–3 недели удобрением для ароидных',
      'Пересаживайте бережно: корни хрупкие и ломкие'
    ],
    intervalMode: 'smart',
    manualInterval: null,
    extra: 'Ценится за фактурные «стёганые» листья. Рыхлый воздушный грунт, корням нужен воздух.',
    waterings: [],
    notes: []
  },
  {
    id: 'caladium',
    name: 'Каладиум Скарлет Флейм',
    latin: 'Caladium «Scarlet Flame»',
    accent: '#F0567E',
    acquiredAt: '2025-05-12',
    wateringIntervalDays: 3,
    tempMin: 21, tempMax: 27, humMin: 60, humMax: 85,
    lightShort: 'Яркий рассеянный',
    lightFull: 'Яркий рассеянный свет делает алую окраску максимально сочной. Прямое солнце прожигает тонкие листья, а глубокая тень «зеленит» их.',
    humidityFull: 'Тонкие листья быстро сохнут — держите 60–85 %: увлажнитель или поддон с влажным керамзитом. Опрыскивайте воздух рядом: капли на листьях оставляют пятна.',
    temperatureFull: 'В период роста 21–27 °C, ниже 18 °C рост останавливается. Клубень зимует в тепле (не ниже 16 °C) в почти сухом грунте.',
    careTips: [
      'В сезон роста поливайте часто, но без застоя воды',
      'Осенью листья отмирают — это период покоя, а не гибель: сведите полив к минимуму',
      'Клубень храните зимой в сухом тёплом месте, весной высадите заново',
      'Подкормка раз в 2 недели в период активного роста',
      'Сок ядовит — работайте с клубнем в перчатках'
    ],
    intervalMode: 'smart',
    manualInterval: null,
    extra: 'Осенью уходит на покой: листья отмирают, клубень хранят почти сухим до весны — это не болезнь.',
    waterings: [],
    notes: []
  },
  {
    id: 'narcissus',
    name: 'Нарциссы',
    latin: 'Narcissus',
    accent: '#F2C230',
    acquiredAt: '2026-07-15',
    wateringIntervalDays: 4,
    tempMin: 10, tempMax: 20, humMin: 40, humMax: 70,
    lightShort: 'Яркий свет, прохлада',
    lightFull: 'Яркий рассеянный свет на прохладном подоконнике — восточное или северное окно. Во время цветения лёгкое притенение от прямого солнца продлевает жизнь цветков.',
    humidityFull: 'К влажности воздуха нетребовательны — обычные 40–70 % подходят. Опрыскивать не нужно, особенно цветки: от капель на лепестках появляются пятна.',
    temperatureFull: 'Чем прохладнее, тем дольше цветение: идеальны 10–18 °C. В жарко натопленной комнате цветки увядают за считанные дни. Не ставьте рядом с батареей.',
    careTips: [
      'Поливайте по краю горшка, не попадая на луковицу — от воды в розетке она загнивает',
      'Грунт держите равномерно влажным в период роста и цветения',
      'Отцветший цветонос срежьте, а листья дайте отмереть естественно — они питают луковицу',
      'После отмирания листвы наступает период покоя: луковицы хранят в сухом прохладном месте',
      'Луковицы и листья ядовиты — держите подальше от детей и животных'
    ],
    intervalMode: 'smart',
    manualInterval: null,
    extra: 'Луковичные с выраженным периодом покоя: после цветения листья отмирают — это норма, а не болезнь. Прохлада продлевает цветение.',
    waterings: [],
    notes: []
  }
];

// Дополняем старые записи и оставляем только данные о растениях.
function migrate(data) {
  data.plants = Array.isArray(data.plants) ? data.plants : [];
  data.settings = data.settings || { lat: null, lon: null };
  if (!data.settings.timezone) data.settings.timezone = accounts.serverTimeZone();
  if (!data.settings.weatherProvider) data.settings.weatherProvider = 'open-meteo';
  data.settings.ai = data.settings.ai || {};
  if (!AI_PROVIDERS.includes(data.settings.ai.provider)) {
    data.settings.ai.provider = 'openrouter';
  }
  if (!data.settings.ai.openrouterModel) data.settings.ai.openrouterModel = OPENROUTER_MODELS[0].id;
  if (!data.settings.ai.openaiModel) data.settings.ai.openaiModel = OPENAI_MODELS[0].id;
  if (!data.settings.ai.gigachatModel) data.settings.ai.gigachatModel = 'GigaChat-2-Pro';
  if (!data.settings.ai.gigachatScope) data.settings.ai.gigachatScope = 'GIGACHAT_API_PERS';
  data.deletedPlantIds = Array.isArray(data.deletedPlantIds)
    ? data.deletedPlantIds.filter((id) => typeof id === 'string')
    : [];
  delete data.pets;
  delete data.deletedPetIds;
  if (!data.noAutoSeed) {
    for (const s of seedPlants) {
      if (!data.deletedPlantIds.includes(s.id) && !data.plants.some((p) => p.id === s.id)) data.plants.push(JSON.parse(JSON.stringify(s)));
    }
  }
  for (const p of data.plants) {
    const seed = seedPlants.find((s) => s.id === p.id);
    for (const k of ['tempMin', 'tempMax', 'humMin', 'humMax', 'lightShort', 'lightFull', 'humidityFull', 'temperatureFull', 'careTips']) {
      if (p[k] === undefined) p[k] = seed ? seed[k] : null;
    }
    if (p.health === undefined) p.health = 5;
    if (p.envTemp === undefined) p.envTemp = null;
    if (p.envHumidity === undefined) p.envHumidity = null;
    if (p.intervalMode === undefined) p.intervalMode = 'smart';
    if (p.manualInterval === undefined) p.manualInterval = null;
    if (p.chats === undefined) p.chats = [];
    if (p.artId === undefined) p.artId = p.id;
    if (!p.isCustom && seedPlants.some((s) => s.id === p.id)) p.isCustom = false;
    if (p.isCustom === undefined && !seedPlants.some((s) => s.id === p.id)) p.isCustom = true;
    fillCatalogCare(p);
  }
  renumberPlantNames(data.plants);
  return data;
}

function careIsEmpty(plant) {
  const tip = plant.careTips && plant.careTips[0];
  return !plant.lightFull || !tip || String(tip).startsWith('Параметры ухода');
}

function fillCatalogCare(plant) {
  const care = PLANT_CARE[plant.artId];
  if (!care) return false;
  if (!careIsEmpty(plant)) {
    // Older versions gave the two Nephrolepis exaltata entries different defaults.
    if (plant.artId !== 'fern-boston' || plant.wateringIntervalDays !== 4) return false;
    plant.wateringIntervalDays = care.wateringIntervalDays;
    return true;
  }
  plant.tempMin = care.tempMin;
  plant.tempMax = care.tempMax;
  plant.humMin = care.humMin;
  plant.humMax = care.humMax;
  plant.lightShort = care.lightShort;
  plant.lightFull = care.lightFull;
  plant.humidityFull = care.humidityFull;
  plant.temperatureFull = care.temperatureFull;
  plant.careTips = care.careTips.slice();
  plant.extra = care.extra;
  plant.wateringIntervalDays = care.wateringIntervalDays;
  if (plant.intervalMode !== 'manual' || !plant.manualInterval) {
    plant.intervalMode = 'smart';
    plant.manualInterval = null;
  }
  return true;
}

function basePlantName(name) {
  return String(name || '').replace(/\s\[\d+\]$/, '').trim();
}

function renumberPlantNames(plants) {
  const groups = new Map();
  for (const plant of plants) {
    const base = basePlantName(plant.name);
    if (!groups.has(base)) groups.set(base, []);
    groups.get(base).push(plant);
  }
  let changed = false;
  for (const [base, group] of groups) {
    if (group.length < 2) {
      if (group[0] && group[0].name !== base) {
        group[0].name = base;
        changed = true;
      }
      continue;
    }
    group.forEach((plant, index) => {
      const next = `${base} [${index + 1}]`;
      if (plant.name !== next) {
        plant.name = next;
        changed = true;
      }
    });
  }
  return changed;
}

function findPlant(id) {
  return userDb().plants.find((p) => p.id === id);
}

const isIsoDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

// Сегодня в часовом поясе из настроек профиля
function localTodayIso() {
  const tz = (userDb().settings && userDb().settings.timezone) || accounts.serverTimeZone();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const g = (t) => parts.find((p) => p.type === t).value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}

// строки YYYY-MM-DD корректно сравниваются лексикографически
const isFutureDate = (s) => s > localTodayIso();

// ---------- Погода (кэш 30 минут, снимок в базе пользователя) ----------

const weatherByUser = new Map();
const WEATHER_TTL_MS = 30 * 60 * 1000;

function weatherSlot() {
  const userId = als.getStore().userId;
  if (!weatherByUser.has(userId)) {
    const snap = userDb().settings && userDb().settings.weatherSnapshot;
    weatherByUser.set(userId, {
      cache: snap && snap.key && snap.data ? { at: snap.at || 0, key: snap.key, data: snap.data } : { at: 0, key: '', data: null },
      refreshing: null
    });
  }
  return weatherByUser.get(userId);
}

function applyWeather(key, data) {
  const slot = weatherSlot();
  slot.cache = { at: Date.now(), key, data };
  userDb().settings.weatherSnapshot = { key, data, at: slot.cache.at };
  saveData();
}

function refreshWeather(userId, lat, lon, provider, key) {
  const slot = weatherByUser.get(userId);
  return fetchWeather(provider, lat, lon)
    .then((data) => {
      slot.cache = { at: Date.now(), key, data };
      const record = accounts.loadUserRecord(userId, migrate);
      record.settings.weatherSnapshot = { key, data, at: slot.cache.at };
      accounts.writeUser(userId);
    })
    .catch((e) => {
      console.error('Погода недоступна:', e.message);
    });
}

// На Pi исходящий HTTPS часто обрывается — тогда браузер сам спрашивает источник и присылает POST /api/weather.
function weatherCacheKey(provider, lat, lon) {
  return `${provider || 'open-meteo'}|${lat},${lon}`;
}

// Снимок из браузера раньше писался как «широта,долгота», серверный запрос — как «провайдер|широта,долгота».
function weatherMatches(key, lat, lon) {
  const place = `${lat},${lon}`;
  return key === place || (typeof key === 'string' && key.endsWith('|' + place));
}

function getWeather() {
  const settings = userDb().settings || {};
  const { lat, lon } = settings;
  if (lat == null || lon == null) return null;
  const provider = settings.weatherProvider || 'open-meteo';
  const key = weatherCacheKey(provider, lat, lon);
  const slot = weatherSlot();
  const fromCache = slot.cache.data && weatherMatches(slot.cache.key, lat, lon) ? slot.cache : null;
  const snap = settings.weatherSnapshot;
  const fromSnap = snap && snap.data && weatherMatches(snap.key, lat, lon)
    ? { at: snap.at || 0, key: snap.key, data: snap.data }
    : null;
  const source = fromCache || fromSnap;
  const isFresh = source && Date.now() - source.at < WEATHER_TTL_MS;
  if (!isFresh && !slot.refreshing) {
    const userId = als.getStore().userId;
    slot.refreshing = refreshWeather(userId, lat, lon, provider, key).finally(() => { slot.refreshing = null; });
  }
  return isFresh ? source.data : null;
}

// ---------- Формулы: статусы условий и рекомендуемый интервал полива ----------

function currentSeason() {
  return wateringSeason(userDb().settings.lat, localTodayIso());
}

// ---------- API ----------

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

function publicProfile({ id, nick }) {
  return { id, nick };
}

app.get('/api/auth/profiles', (req, res) => {
  res.json({ profiles: accounts.loadUsers().map(publicProfile), limit: accounts.PROFILE_LIMIT });
});

app.post('/api/auth/register', (req, res) => {
  const nick = typeof req.body.nick === 'string' ? req.body.nick.trim().normalize('NFC') : '';
  if (!nick || [...nick].length > 32 || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(nick)) {
    return res.status(400).json({ error: 'Укажите имя профиля (1–32 символа)' });
  }
  const users = accounts.loadUsers();
  if (users.some((u) => u.nick.normalize('NFC').toLowerCase() === nick.toLowerCase())) {
    return res.status(409).json({ error: 'Такой профиль уже есть' });
  }
  if (users.length >= accounts.PROFILE_LIMIT) {
    return res.status(409).json({ error: 'Можно создать не более 3 профилей' });
  }
  const language = ['en', 'ru'].includes(req.body.language) ? req.body.language : 'ru';
  const user = { id: crypto.randomUUID(), nick, createdAt: new Date().toISOString() };
  accounts.createUserFiles(user.id, migrate({
    noAutoSeed: true,
    plants: [],
    settings: { lat: null, lon: null, language }
  }));
  accounts.saveUsers([...users, user]);
  issueSession(req, res, user);
  res.json({ user: publicProfile(user) });
});

app.post('/api/auth/login', (req, res) => {
  const user = accounts.loadUsers().find((u) => u.id === req.body.id);
  if (!user) return res.status(404).json({ error: 'Профиль не найден' });
  issueSession(req, res, user);
  res.json({ user: publicProfile(user) });
});

app.use('/api', (req, res, next) => {
  const token = readCookie(req, 'sid');
  const session = token && sessions[token];
  const user = session && session.exp > Date.now()
    ? accounts.loadUsers().find((u) => u.id === session.userId)
    : null;
  // Another tab may have switched profiles since this page was opened.
  const expectedProfile = req.get('X-Planty-Profile');
  if (user && expectedProfile && expectedProfile !== user.id) {
    return res.status(401).json({ error: 'Нужно войти' });
  }
  if (!user) {
    if (req.path === '/auth/logout') return next();
    return res.status(401).json({ error: 'Нужно войти' });
  }
  try {
    const data = accounts.loadUserRecord(user.id, migrate);
    als.run({ userId: user.id, db: data, nick: user.nick }, () => next());
  } catch (_) {
    res.status(500).json({ error: 'Не удалось открыть данные профиля' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = readCookie(req, 'sid');
  if (token && sessions[token]) {
    delete sessions[token];
    accounts.saveSessions(sessions);
  }
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const store = als.getStore();
  res.json({ user: { id: store.userId, nick: store.nick } });
});

app.get('/api/plants', async (req, res) => {
  const weather = await getWeather();
  const season = currentSeason();
  res.json({
    plants: userDb().plants.map((p) => ({ ...p, computed: computePlant(p, weather, season) })),
    settings: publicSettings(userDb().settings),
    weather,
    llmEnabled: llmReady(userDb().settings),
    catalog: {
      plantArtIds: PLANT_ART_IDS,
      plantMeta: Object.fromEntries(Object.entries(PLANT_META).map(([id, [name, latin]]) => [id, { name, latin }])),
      lights: LIGHT_OPTIONS,
      accents: PLANT_ACCENTS,
      timezones: timezoneChoices(),
      serverTimezone: accounts.serverTimeZone(),
      weatherProviders: WEATHER_PROVIDERS,
      aiModels: { openrouter: OPENROUTER_MODELS, openai: OPENAI_MODELS, gigachat: GIGACHAT_MODELS },
      gigachatScopes: GIGACHAT_SCOPES
    }
  });
});

app.post('/api/plants', (req, res) => {
  const { name, artId, accent, lightId, tempMin, tempMax, wateringIntervalDays, acquiredAt } = req.body;
  if (!PLANT_ART_IDS.includes(artId) || !PLANT_META[artId]) {
    return res.status(400).json({ error: 'Выберите растение из каталога' });
  }
  if (!isIsoDate(acquiredAt)) return res.status(400).json({ error: 'Нужна дата «в доме с»' });
  if (isFutureDate(acquiredAt)) return res.status(400).json({ error: 'Дата появления не может быть в будущем' });
  const [catalogName, catalogLatin] = PLANT_META[artId];
  const color = PLANT_ACCENTS.includes(accent) ? accent : PLANT_ACCENTS[Math.floor(Math.random() * PLANT_ACCENTS.length)];
  let plant;
  if (artId === 'other') {
    const light = LIGHT_OPTIONS.find((item) => item.id === lightId);
    if (!light) return res.status(400).json({ error: 'Выберите свет из списка' });
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) : '';
    if (!cleanName) return res.status(400).json({ error: 'Укажите название растения' });
    const tMin = Number(tempMin);
    const tMax = Number(tempMax);
    if (!Number.isFinite(tMin) || !Number.isFinite(tMax)) return res.status(400).json({ error: 'Укажите температуру' });
    if (tMin > tMax) return res.status(400).json({ error: 'Минимальная температура не может быть выше максимальной' });
    const interval = Math.round(Number(wateringIntervalDays));
    if (!(interval >= 1 && interval <= 60)) return res.status(400).json({ error: 'Интервал полива — от 1 до 60 дней' });
    plant = {
      id: crypto.randomUUID(),
      artId,
      name: cleanName,
      latin: '—',
      accent: color,
      acquiredAt,
      wateringIntervalDays: interval,
      tempMin: tMin,
      tempMax: tMax,
      humMin: 40,
      humMax: 70,
      lightShort: light.short,
      lightFull: light.full,
      humidityFull: 'Влажность 40–70 %.',
      temperatureFull: `Температура ${tMin}–${tMax} °C.`,
      careTips: ['Параметры ухода заданы вами — при необходимости уточняйте в чате с ботаником.'],
      intervalMode: 'manual',
      manualInterval: interval,
      extra: 'Растение добавлено вручную; полив по заданному интервалу.',
      isCustom: true
    };
  } else {
    const care = PLANT_CARE[artId];
    if (!care) return res.status(400).json({ error: 'Для этого растения нет карточки ухода' });
    plant = {
      id: crypto.randomUUID(),
      artId,
      name: catalogName,
      latin: catalogLatin,
      accent: color,
      acquiredAt,
      wateringIntervalDays: care.wateringIntervalDays,
      tempMin: care.tempMin,
      tempMax: care.tempMax,
      humMin: care.humMin,
      humMax: care.humMax,
      lightShort: care.lightShort,
      lightFull: care.lightFull,
      humidityFull: care.humidityFull,
      temperatureFull: care.temperatureFull,
      careTips: care.careTips.slice(),
      intervalMode: 'smart',
      manualInterval: null,
      extra: care.extra,
      isCustom: false
    };
  }
  Object.assign(plant, { waterings: [], notes: [], chats: [], health: 5, envTemp: null, envHumidity: null });
  userDb().plants.push(plant);
  renumberPlantNames(userDb().plants);
  saveData();
  res.status(201).json(plant);
});

app.delete('/api/plants/:id', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  if (seedPlants.some((s) => s.id === plant.id)) {
    if (!userDb().deletedPlantIds.includes(plant.id)) userDb().deletedPlantIds.push(plant.id);
  }
  userDb().plants = userDb().plants.filter((p) => p.id !== plant.id);
  renumberPlantNames(userDb().plants);
  saveData();
  res.json({ ok: true });
});

app.post('/api/settings', (req, res) => {
  const s = userDb().settings;
  const body = req.body || {};
  let dropWeather = false;
  if (body.lat !== undefined || body.lon !== undefined) {
    const { lat, lon } = body;
    const okLat = typeof lat === 'number' && lat >= -90 && lat <= 90;
    const okLon = typeof lon === 'number' && lon >= -180 && lon <= 180;
    if (!okLat || !okLon) return res.status(400).json({ error: 'Нужны координаты: широта −90…90, долгота −180…180' });
    s.lat = Math.round(lat * 10000) / 10000;
    s.lon = Math.round(lon * 10000) / 10000;
    dropWeather = true;
  }
  if (body.timezone !== undefined) {
    if (!isTimeZone(body.timezone)) return res.status(400).json({ error: 'Неизвестный часовой пояс' });
    s.timezone = body.timezone;
  }
  if (body.language !== undefined) {
    const allowed = ['en', 'ru'];
    if (!allowed.includes(body.language)) return res.status(400).json({ error: 'Неизвестный язык' });
    s.language = body.language;
  }
  if (body.weatherProvider !== undefined) {
    if (!WEATHER_PROVIDERS.some((p) => p.id === body.weatherProvider)) {
      return res.status(400).json({ error: 'Неизвестный источник погоды' });
    }
    if (s.weatherProvider !== body.weatherProvider) dropWeather = true;
    s.weatherProvider = body.weatherProvider;
  }
  if (body.ai && typeof body.ai === 'object') {
    const ai = s.ai;
    if (AI_PROVIDERS.includes(body.ai.provider)) ai.provider = body.ai.provider;
    if (typeof body.ai.openrouterModel === 'string' && body.ai.openrouterModel.trim()) {
      ai.openrouterModel = body.ai.openrouterModel.trim().slice(0, 120);
    }
    if (typeof body.ai.openaiModel === 'string' && body.ai.openaiModel.trim()) {
      ai.openaiModel = body.ai.openaiModel.trim().slice(0, 80);
    }
    if (typeof body.ai.gigachatModel === 'string' && body.ai.gigachatModel.trim()) {
      ai.gigachatModel = body.ai.gigachatModel.trim().slice(0, 80);
    }
    if (GIGACHAT_SCOPES.some((scope) => scope.id === body.ai.gigachatScope)) ai.gigachatScope = body.ai.gigachatScope;
    if (typeof body.ai.openrouterKey === 'string' && body.ai.openrouterKey.trim()) ai.openrouterKey = body.ai.openrouterKey.trim();
    if (typeof body.ai.openaiKey === 'string' && body.ai.openaiKey.trim()) ai.openaiKey = body.ai.openaiKey.trim();
    if (typeof body.ai.gigachatKey === 'string' && body.ai.gigachatKey.trim()) ai.gigachatKey = body.ai.gigachatKey.trim();
  }
  if (dropWeather) {
    const slot = weatherSlot();
    slot.cache = { at: 0, key: '', data: null };
    delete s.weatherSnapshot;
  }
  saveData();
  res.json({ settings: publicSettings(s), llmEnabled: llmReady(s) });
});

// Погода с устройства пользователя (браузер), если Raspberry Pi не достучался до Open-Meteo по HTTPS
app.post('/api/weather', (req, res) => {
  const { lat, lon } = userDb().settings || {};
  if (lat == null || lon == null) return res.status(400).json({ error: 'Сначала задайте координаты дома' });
  const { temp, hum } = req.body;
  const okTemp = typeof temp === 'number' && temp >= -60 && temp <= 60;
  const okHum = typeof hum === 'number' && hum >= 0 && hum <= 100;
  if (!okTemp || !okHum) return res.status(400).json({ error: 'Нужны temp и hum — числа в разумных пределах' });
  const provider = (userDb().settings || {}).weatherProvider || 'open-meteo';
  const key = weatherCacheKey(provider, lat, lon);
  const data = { temp: Math.round(temp * 10) / 10, hum: Math.round(hum) };
  applyWeather(key, data);
  res.json({ weather: data });
});

app.post('/api/plants/:id/waterings', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  const { date } = req.body;
  if (!isIsoDate(date)) return res.status(400).json({ error: 'Нужна дата в формате ГГГГ-ММ-ДД' });
  if (isFutureDate(date)) return res.status(400).json({ error: 'Нельзя отметить полив будущим числом' });
  if (!plant.waterings.includes(date)) {
    plant.waterings.push(date);
    plant.waterings.sort();
    saveData();
  }
  res.json(plant);
});

app.delete('/api/plants/:id/waterings/:date', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  plant.waterings = plant.waterings.filter((d) => d !== req.params.date);
  saveData();
  res.json(plant);
});

app.patch('/api/plants/:id', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  const { acquiredAt, envTemp, envHumidity, health } = req.body;
  if (acquiredAt !== undefined) {
    if (!isIsoDate(acquiredAt)) return res.status(400).json({ error: 'Нужна дата в формате ГГГГ-ММ-ДД' });
    if (isFutureDate(acquiredAt)) return res.status(400).json({ error: 'Дата появления не может быть в будущем' });
    plant.acquiredAt = acquiredAt;
  }
  if (envTemp !== undefined) {
    if (envTemp !== null && !(typeof envTemp === 'number' && envTemp >= -30 && envTemp <= 50)) {
      return res.status(400).json({ error: 'Температура должна быть числом от −30 до 50' });
    }
    plant.envTemp = envTemp;
  }
  if (envHumidity !== undefined) {
    if (envHumidity !== null && !(typeof envHumidity === 'number' && envHumidity >= 0 && envHumidity <= 100)) {
      return res.status(400).json({ error: 'Влажность должна быть числом от 0 до 100' });
    }
    plant.envHumidity = envHumidity;
  }
  if (health !== undefined) {
    if (!(Number.isInteger(health) && health >= 0 && health <= 5)) {
      return res.status(400).json({ error: 'Здоровье — целое число от 0 до 5' });
    }
    plant.health = health;
  }
  const { intervalMode, manualInterval } = req.body;
  if (intervalMode !== undefined) {
    if (intervalMode !== 'smart' && intervalMode !== 'manual') {
      return res.status(400).json({ error: 'Режим интервала: smart или manual' });
    }
    plant.intervalMode = intervalMode;
  }
  if (manualInterval !== undefined) {
    if (manualInterval !== null && !(Number.isInteger(manualInterval) && manualInterval >= 1 && manualInterval <= 60)) {
      return res.status(400).json({ error: 'Интервал — целое число от 1 до 60 дней' });
    }
    plant.manualInterval = manualInterval;
  }
  saveData();
  res.json(plant);
});

app.post('/api/plants/:id/notes', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Заметка пустая' });
  const now = new Date().toISOString();
  plant.notes.unshift({ id: crypto.randomUUID(), text, createdAt: now, updatedAt: now });
  saveData();
  res.json(plant);
});

app.patch('/api/plants/:id/notes/:noteId', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  const note = plant.notes.find((n) => n.id === req.params.noteId);
  if (!note) return res.status(404).json({ error: 'Заметка не найдена' });
  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Заметка пустая' });
  note.text = text;
  note.updatedAt = new Date().toISOString();
  saveData();
  res.json(plant);
});

app.delete('/api/plants/:id/notes/:noteId', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  plant.notes = plant.notes.filter((n) => n.id !== req.params.noteId);
  saveData();
  res.json(plant);
});

app.delete('/api/plants/:id/chats/:chatId', (req, res) => {
  const plant = findPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });
  plant.chats = plant.chats.filter((c) => c.id !== req.params.chatId);
  saveData();
  res.json(plant);
});

// ---------- Чат с ботаником ----------

function plantAgeText(acquiredAt) {
  const from = new Date(acquiredAt);
  const now = new Date();
  let months = (now.getFullYear() - from.getFullYear()) * 12 + (now.getMonth() - from.getMonth());
  if (now.getDate() < from.getDate()) months -= 1;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (months <= 0) return 'меньше месяца в доме';
  return [years > 0 ? `${years} г.` : '', rest > 0 ? `${rest} мес.` : ''].filter(Boolean).join(' ');
}

function replyLanguageName() {
  const id = (userDb().settings && userDb().settings.language) || 'ru';
  const names = { en: 'английском', ru: 'русском' };
  return names[id] || 'русском';
}

function buildSystemPrompt(plant, weather, comp) {
  const recent = plant.waterings.slice(-10).join(', ') || 'ещё не отмечались';
  const notes = plant.notes.length
    ? plant.notes.map((n) => `- ${n.text}`).join('\n')
    : 'нет';
  const statusWord = (s) => (s === 'good' ? 'подходит' : s === 'warn' ? 'не совсем подходит' : s === 'bad' ? 'сильно не подходит' : 'нет данных');
  const src = (s) => (s === 'manual' ? 'введено владельцем вручную' : s === 'weather' ? 'взято из уличной погоды, в помещении может отличаться' : '');
  return `Ты — дружелюбный ботаник-консультант в домашнем приложении по уходу за растениями.
Отвечай на языке пользователя (${replyLanguageName()}), коротко и по делу, тёплым тоном, без лишней воды. Можно уместные эмодзи, но умеренно.

Карточка растения, о котором идёт разговор:
- Название: ${plant.name} (${plant.latin})
- В доме с: ${plant.acquiredAt} (возраст: ${plantAgeText(plant.acquiredAt)})
- Самочувствие по оценке владельца: ${plant.health} из 5 ❤️
- Свет: ${plant.lightFull}
- Влажность (норма ${plant.humMin}–${plant.humMax} %): ${plant.humidityFull}
- Температура (норма ${plant.tempMin}–${plant.tempMax} °C): ${plant.temperatureFull}
- Особенности: ${plant.extra}
- Рекомендации по уходу:
${(plant.careTips || []).map((t) => `  - ${t}`).join('\n')}

Текущие условия:
- Погода на улице: ${weather ? `${weather.temp} °C, влажность ${weather.hum} %` : 'нет данных (координаты не заданы)'}
- Температура у растения: ${comp.effTemp != null ? `${comp.effTemp} °C (${src(comp.tempSource)}) — ${statusWord(comp.tempStatus)}` : 'нет данных'}
- Влажность у растения: ${comp.effHum != null ? `${comp.effHum} % (${src(comp.humSource)}) — ${statusWord(comp.humStatus)}` : 'нет данных'}
- Сезон: ${comp.season || 'сезонная поправка не применяется'}

Полив:
- Базовый интервал: раз в ${plant.wateringIntervalDays} дн.
- Умный интервал проверки потребности в поливе: раз в ${comp.recommendedInterval} дн. Учитывай состояние субстрата, корней и период покоя. Дата проверки не означает обязательный полив.
- Режим: ${plant.intervalMode === 'manual' ? `ручной — владелец сам задал раз в ${plant.manualInterval} дн.` : 'умный (по формуле приложения)'}
- Действующий интервал, по которому строится расписание: раз в ${comp.activeInterval} дн.
- Последние отмеченные поливы: ${recent}

Заметки владельца:
${notes}

Сегодня ${localTodayIso()}. Опирайся на эти данные, когда советуешь по поливу и уходу.`;
}

app.post('/api/ai/models', async (req, res) => {
  const provider = AI_PROVIDERS.includes(req.body.provider) ? req.body.provider : 'openrouter';
  const ai = userDb().settings.ai || {};
  const typed = typeof req.body.key === 'string' ? req.body.key.trim() : '';
  const stored = provider === 'gigachat' ? ai.gigachatKey : provider === 'openai' ? ai.openaiKey : ai.openrouterKey;
  const key = typed || stored;
  if (!key) return res.status(400).json({ error: 'Сначала введите API-ключ' });
  const scope = GIGACHAT_SCOPES.some((item) => item.id === req.body.scope)
    ? req.body.scope
    : (ai.gigachatScope || 'GIGACHAT_API_PERS');
  try {
    const models = await listModels(provider, key, scope);
    res.json({ models });
  } catch (e) {
    res.status(502).json({ error: 'Не удалось загрузить модели: ' + e.message });
  }
});

function appendChatTurn(plant, chat, message, reply) {
  const now = new Date().toISOString();
  let target = chat;
  if (!target) {
    target = { id: crypto.randomUUID(), title: message.slice(0, 48), createdAt: now, updatedAt: now, messages: [] };
    if (!Array.isArray(plant.chats)) plant.chats = [];
    plant.chats.unshift(target);
  }
  target.messages.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
  target.updatedAt = now;
  return target;
}

app.post('/api/chat', async (req, res) => {
  const ai = userDb().settings.ai || {};
  if (!llmReady(userDb().settings)) {
    return res.status(503).json({ error: 'Чат выключен: в настройках укажите ключ OpenRouter, OpenAI или Сбера.' });
  }
  const plant = req.body.plantId ? findPlant(req.body.plantId) : null;
  if (!plant) return res.status(404).json({ error: 'Растение не найдено' });

  const message = typeof req.body.message === 'string' ? req.body.message.trim().slice(0, 4000) : '';
  if (!message) return res.status(400).json({ error: 'Нет сообщения пользователя' });

  const chatId = req.body.chatId || null;
  const chat = chatId ? plant.chats.find((c) => c.id === chatId) : null;
  if (chatId && !chat) return res.status(404).json({ error: 'Чат не найден' });

  const history = (chat ? chat.messages : [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  const clean = [...history, { role: 'user', content: message }];

  const weather = await getWeather();
  const systemPrompt = buildSystemPrompt(plant, weather, computePlant(plant, weather, currentSeason()));
  const messages = [{ role: 'system', content: systemPrompt }, ...clean];

  try {
    const reply = await completeChat(ai, messages);
    const target = appendChatTurn(plant, chat, message, reply);
    saveData();
    res.json({ reply, chatId: target.id });
  } catch (e) {
    res.status(502).json({ error: 'Не удалось получить ответ: ' + e.message });
  }
});

function clipText(value, max) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function numIn(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(max, Math.max(min, n)));
}

function parseCareReply(text) {
  let raw = String(text || '').trim();
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) raw = fence[1].trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Не удалось разобрать ответ модели');
  let data;
  try { data = JSON.parse(raw.slice(start, end + 1)); } catch (_) {
    throw new Error('Не удалось разобрать ответ модели');
  }
  const tempMin = numIn(data.tempMin, -5, 45);
  const tempMax = numIn(data.tempMax, -5, 45);
  const humMin = numIn(data.humMin, 0, 100);
  const humMax = numIn(data.humMax, 0, 100);
  const lightShort = clipText(data.lightShort, 48);
  const lightFull = clipText(data.lightFull, 700);
  const humidityFull = clipText(data.humidityFull, 700);
  const temperatureFull = clipText(data.temperatureFull, 700);
  const careTips = (Array.isArray(data.careTips) ? data.careTips : [])
    .map((tip) => clipText(tip, 240))
    .filter(Boolean)
    .slice(0, 6);
  if (tempMin == null || tempMax == null || tempMin > tempMax) throw new Error('Не удалось разобрать ответ модели');
  if (humMin == null || humMax == null || humMin > humMax) throw new Error('Не удалось разобрать ответ модели');
  if (!lightShort || !lightFull || !humidityFull || !temperatureFull || !careTips.length) {
    throw new Error('Не удалось разобрать ответ модели');
  }
  return { tempMin, tempMax, humMin, humMax, lightShort, lightFull, humidityFull, temperatureFull, careTips };
}

function careFillMessages(latin) {
  return [
    {
      role: 'system',
      content: `Ты домашний ботаник. Верни только JSON без пояснений и без markdown.
Текстовые поля напиши на ${replyLanguageName()} языке. Температура в °C, влажность в процентах.
Схема:
{"lightShort":"короткая подпись света","lightFull":"абзац про свет","humMin":40,"humMax":70,"humidityFull":"абзац про влажность","tempMin":18,"tempMax":26,"temperatureFull":"абзац про температуру","careTips":["совет","совет","совет","совет"]}
careTips — 4 или 5 конкретных советов: полив, грунт, подкормка, типичные ошибки.`
    },
    { role: 'user', content: `Латинское название: ${latin}` }
  ];
}

function readLatinName(body) {
  const latin = typeof body.latin === 'string' ? body.latin.trim().replace(/\s+/g, ' ').slice(0, 120) : '';
  if (!/^[\p{L}\p{M}0-9 .'\-×x()]{2,120}$/u.test(latin)) return '';
  return latin;
}

function applyAiCare(plant, care, latin) {
  plant.latin = latin;
  plant.lightShort = care.lightShort;
  plant.lightFull = care.lightFull;
  plant.humMin = care.humMin;
  plant.humMax = care.humMax;
  plant.humidityFull = care.humidityFull;
  plant.tempMin = care.tempMin;
  plant.tempMax = care.tempMax;
  plant.temperatureFull = care.temperatureFull;
  plant.careTips = care.careTips;
  plant.extra = care.careTips[0];
  plant.aiCare = true;
}

function ownPlantOrError(req, res) {
  const plant = findPlant(req.params.id);
  if (!plant) {
    res.status(404).json({ error: 'Растение не найдено' });
    return null;
  }
  if (plant.artId !== 'other') {
    res.status(400).json({ error: 'Заполнить уход можно только у своего растения' });
    return null;
  }
  return plant;
}

app.post('/api/plants/:id/ai-care', async (req, res) => {
  const plant = ownPlantOrError(req, res);
  if (!plant) return;
  if (!llmReady(userDb().settings)) {
    return res.status(503).json({ error: 'Чат выключен: в настройках укажите ключ OpenRouter, OpenAI или Сбера.' });
  }
  const latin = readLatinName(req.body || {});
  if (!latin) return res.status(400).json({ error: 'Укажите латинское название' });
  const ai = userDb().settings.ai || {};
  const messages = careFillMessages(latin);
  const opts = { temperature: 0.2, maxTokens: 1600 };
  try {
    const reply = await completeChat(ai, messages, opts);
    applyAiCare(plant, parseCareReply(reply), latin);
    saveData();
    res.json({ ok: true });
  } catch (e) {
    const known = e.message === 'Не удалось разобрать ответ модели';
    res.status(502).json({ error: known ? e.message : ('Не удалось получить ответ: ' + e.message) });
  }
});

function openBrowser(url) {
  const { spawn } = require('child_process');
  const options = { detached: true, stdio: 'ignore', windowsHide: true };
  let child;
  if (process.platform === 'win32') {
    child = spawn('rundll32', ['url.dll,FileProtocolHandler', url], options);
  } else if (process.platform === 'darwin') {
    child = spawn('open', [url], options);
  } else {
    child = spawn('xdg-open', [url], options);
  }
  child.on('error', () => {});
  child.unref();
}

const server = app.listen(PORT, HOST, () => {
  const url = `http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${server.address().port}`;
  console.log(`🌿 Planty (Поливайка): ${url}`);
  console.log(`Часовой пояс сервера: ${accounts.serverTimeZone()}`);
  if (process.env.OPEN_BROWSER === '1') openBrowser(url);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const url = `http://localhost:${PORT}`;
    console.log(`Planty уже запущена: ${url}`);
    if (process.env.OPEN_BROWSER === '1') openBrowser(url);
    process.exit(0);
  }
  console.error(err);
  process.exit(1);
});
