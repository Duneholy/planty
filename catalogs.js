// Справочники для API и клиента (растения, освещение, цвета)

const PLANT_ART_IDS = [
  'zamioculcas', 'dracaena', 'ficus', 'calathea', 'anthurium', 'caladium', 'narcissus',
  'chlorophytum-lemon', 'nephrolepis', 'adenium',
  'monstera', 'pothos', 'aloe', 'sansevieria', 'philodendron', 'begonia', 'orchid',
  'cactus-barrel', 'cactus-opuntia', 'lavender', 'basil', 'mint', 'rosemary', 'tulip',
  'violet', 'peperomia', 'hoya', 'bromeliad', 'spathiphyllum', 'dieffenbachia',
  'aglaonema', 'tradescantia', 'maranta', 'strelitzia', 'yucca', 'schefflera', 'croton',
  'fern-boston', 'ivy', 'echeveria', 'jade', 'kalanchoe', 'pilea', 'rubber-plant',
  'palm-areca', 'citrus', 'geranium', 'spathiphyllum-mini', 'oxalis', 'asparagus-fern',
  'other'
];

const PLANT_META = {
  zamioculcas: ['Замиокулькас', 'Zamioculcas zamiifolia'],
  dracaena: ['Драцена', 'Dracaena marginata'],
  ficus: ['Фикус', 'Ficus benjamina'],
  calathea: ['Калатея', 'Calathea roseopicta'],
  anthurium: ['Антуриум', 'Anthurium'],
  caladium: ['Каладиум', 'Caladium'],
  narcissus: ['Нарцисс', 'Narcissus'],
  'chlorophytum-lemon': ['Хлорофитум', 'Chlorophytum comosum'],
  nephrolepis: ['Нефролепис', 'Nephrolepis exaltata'],
  adenium: ['Адениум', 'Adenium obesum'],
  monstera: ['Монстера', 'Monstera deliciosa'],
  pothos: ['Эпипремнум', 'Epipremnum aureum'],
  aloe: ['Алоэ', 'Aloe vera'],
  sansevieria: ['Сансевиерия', 'Dracaena trifasciata'],
  philodendron: ['Филодендрон', 'Philodendron'],
  begonia: ['Бегония', 'Begonia'],
  orchid: ['Орхидея', 'Phalaenopsis'],
  'cactus-barrel': ['Эхинокактус', 'Echinocactus grusonii'],
  'cactus-opuntia': ['Опунция', 'Opuntia'],
  lavender: ['Лаванда', 'Lavandula'],
  basil: ['Базилик', 'Ocimum basilicum'],
  mint: ['Мята', 'Mentha'],
  rosemary: ['Розмарин', 'Salvia rosmarinus'],
  tulip: ['Тюльпан', 'Tulipa'],
  violet: ['Фиалка', 'Saintpaulia'],
  peperomia: ['Пеперомия', 'Peperomia'],
  hoya: ['Хойя', 'Hoya carnosa'],
  bromeliad: ['Гузмания', 'Guzmania'],
  spathiphyllum: ['Спатифиллум', 'Spathiphyllum'],
  dieffenbachia: ['Диффенбахия', 'Dieffenbachia'],
  aglaonema: ['Аглаонема', 'Aglaonema'],
  tradescantia: ['Традесканция', 'Tradescantia'],
  maranta: ['Маранта', 'Maranta leuconeura'],
  strelitzia: ['Стрелиция', 'Strelitzia reginae'],
  yucca: ['Юкка', 'Yucca'],
  schefflera: ['Шеффлера', 'Schefflera'],
  croton: ['Кротон', 'Codiaeum variegatum'],
  'fern-boston': ['Папоротник', 'Nephrolepis exaltata'],
  ivy: ['Плющ', 'Hedera helix'],
  echeveria: ['Эхеверия', 'Echeveria'],
  jade: ['Толстянка', 'Crassula ovata'],
  kalanchoe: ['Каланхоэ', 'Kalanchoe blossfeldiana'],
  pilea: ['Пилея', 'Pilea peperomioides'],
  'rubber-plant': ['Каучуконос', 'Ficus elastica'],
  'palm-areca': ['Арека', 'Dypsis lutescens'],
  citrus: ['Цитрус', 'Citrus'],
  geranium: ['Герань', 'Pelargonium'],
  'spathiphyllum-mini': ['Спатифиллум', 'Spathiphyllum'],
  oxalis: ['Кислица', 'Oxalis triangularis'],
  'asparagus-fern': ['Аспарагус', 'Asparagus setaceus'],
  other: ['Другое', '']
};

const LIGHT_OPTIONS = [
  { id: 'bright', short: 'Много яркого света', full: 'Самое светлое место в доме, без долгого полуденного солнца. В тени листья мельчают и бледнеют.' },
  { id: 'diffused', short: 'Яркий рассеянный', full: 'Яркий рассеянный свет у восточного или западного окна. Прямые полуденные лучи оставляют ожоги.' },
  { id: 'partial', short: 'Полутень', full: 'Мягкий свет или полутень. Прямое солнце выцветает окраску, глубокая тень делает её бледной.' },
  { id: 'shade', short: 'Тень', full: 'Спокойно растёт в глубине комнаты. Прямое солнце не нужно и часто вредно.' },
  { id: 'sun', short: 'Прямое солнце', full: 'Нужно несколько часов прямого солнца. В самый жаркий полдень лучше слегка отодвинуть от стекла.' }
];

const PLANT_ACCENTS = [
  '#3BA55D', '#F5A503', '#FF5C39', '#A96FD6', '#3E8EDE', '#F0567E', '#F2C230', '#9BC53D',
  '#1E9E6E', '#D6478C', '#2E9E52', '#57C878', '#7FB531', '#4FA3E0', '#E2795B', '#8E5DB5'
];

module.exports = { PLANT_ART_IDS, PLANT_ACCENTS, PLANT_META, LIGHT_OPTIONS };