const test = require('node:test');
const assert = require('node:assert/strict');
const { PLANT_ART_IDS } = require('../catalogs');
const { PLANT_CARE } = require('../lib/plant-care');
const { computePlant, wateringSeason } = require('../lib/watering');

function plant(artId, inputs = {}) {
  return { artId, ...PLANT_CARE[artId], ...inputs };
}

test('all catalog entries have a smart interval and a check for their growing medium', () => {
  for (const id of PLANT_ART_IDS.filter((id) => id !== 'other')) {
    const item = plant(id);
    const normal = computePlant(item, null, null);
    assert.notEqual(normal.waterCheck, 'custom', id);
    assert.equal(normal.activeInterval, item.wateringIntervalDays, id);
    for (const season of ['весна', 'лето', 'осень', 'зима']) {
      const base = computePlant(item, null, season).activeInterval;
      const hot = computePlant(plant(id, { envTemp: 35, envHumidity: 10 }), null, season);
      const cold = computePlant(plant(id, { envTemp: 8, envHumidity: 95 }), null, season);
      assert.ok(Number.isInteger(base) && base >= 1 && base <= 60, id);
      assert.ok(hot.activeInterval <= base && cold.activeInterval >= base, id);
    }
  }
  assert.equal(PLANT_CARE.nephrolepis.wateringIntervalDays, PLANT_CARE['fern-boston'].wateringIntervalDays);
});

test('local dates follow the hemisphere and do not assume winter in the tropics or with no location', () => {
  for (const [month, north, south] of [
    ['12', 'зима', 'лето'], ['02', 'зима', 'лето'], ['03', 'весна', 'осень'],
    ['06', 'лето', 'зима'], ['09', 'осень', 'весна']
  ]) {
    const date = '2026-' + month + '-01';
    assert.equal(wateringSeason(55, date), north);
    assert.equal(wateringSeason(-35, date), south);
    for (const lat of [null, 0, 15, -20]) assert.equal(wateringSeason(lat, date), null);
  }
});

test('winter affects dry and moisture-loving plants differently and does not assume bulb dormancy', () => {
  const winter = (id) => computePlant(plant(id), null, 'зима');
  assert.ok(winter('aloe').factors.season > winter('calathea').factors.season);
  assert.equal(winter('tulip').factors.season, 1);
  assert.equal(winter('narcissus').waterCheck, 'summerBulb');
  assert.equal(winter('oxalis').waterCheck, 'oxalis');
  assert.equal(winter('caladium').waterCheck, 'winterRest');
  assert.equal(winter('orchid').waterCheck, 'orchid');
  assert.equal(winter('bromeliad').waterCheck, 'rosette');
});

test('outside weather does not become indoor readings and cannot extend checks during a freeze', () => {
  const frozen = computePlant(plant('calathea'), { temp: -15, hum: 95 }, 'зима');
  assert.equal(frozen.activeInterval, computePlant(plant('calathea'), null, 'зима').activeInterval);
  assert.equal(frozen.effTemp, null);
  assert.equal(frozen.humStatus, null);
  const weather = { temp: 36, hum: 10 };
  const mixed = computePlant(plant('aloe', { envTemp: 22 }), weather, 'лето');
  assert.equal(mixed.tempSource, 'manual');
  assert.equal(mixed.humSource, 'weather');
  assert.equal(mixed.factors.temp, 1);
  assert.ok(mixed.factors.hum < 1);
  const measured = plant('aloe', { envTemp: 22, envHumidity: 40 });
  assert.deepEqual(computePlant(measured, weather, 'лето'), computePlant(measured, null, 'лето'));
});

test('the same indoor readings are interpreted relative to the species', () => {
  const room = { envTemp: 28, envHumidity: 30 };
  const cactus = computePlant(plant('cactus-barrel', room), null, 'лето');
  const fern = computePlant(plant('nephrolepis', room), null, 'лето');
  assert.deepEqual(cactus.factors, { season: 1, temp: 1, hum: 1 });
  assert.ok(fern.factors.temp < 1 && fern.factors.hum < 1);
});

test('manual schedules and custom plants retain the full 1–60 day range', () => {
  for (const days of [1, 60]) {
    const custom = plant('other', { wateringIntervalDays: days });
    assert.equal(computePlant(custom, null, null).recommendedInterval, days);
    const manual = plant('orchid', { intervalMode: 'manual', manualInterval: days });
    assert.equal(computePlant(manual, { temp: 35, hum: 10 }, 'зима').activeInterval, days);
  }
});
