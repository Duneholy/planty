const { PLANT_CARE } = require('./plant-care');

// These are estimates for the next check, not measurements of soil moisture.
// The base interval describes active growth. In lower light, slow the checks
// less for plants needing evenly moist compost than for drought-tolerant ones.
const COOL_SEASON_FACTORS = {
  moist:      { осень: 1.1, зима: 1.2 },
  surface:    { осень: 1.15, зима: 1.35 },
  dry:        { осень: 1.25, зима: 1.75 },
  winterRest: { осень: 1.3, зима: 1.75 },
  orchid:     { осень: 1.1, зима: 1.2 },
  custom:     { осень: 1.15, зима: 1.35 }
};

function wateringSeason(latitude, localDate) {
  // Avoid assuming northern seasons without a location, or imposing a
  // temperate winter on tropical homes with little change in day length.
  if (!Number.isFinite(latitude) || Math.abs(latitude) <= 23.44) return null;
  const month = Number(localDate.slice(5, 7));
  const offset = latitude < 0 ? 6 : 0;
  return ['зима', 'весна', 'лето', 'осень'][Math.floor(((month + offset) % 12) / 3)];
}

function rangeStatus(value, min, max, margin) {
  if (value == null || min == null || max == null) return null;
  if (value >= min && value <= max) return 'good';
  if (value >= min - margin && value <= max + margin) return 'warn';
  return 'bad';
}

function computePlant(plant, weather, season) {
  const waterCheck = PLANT_CARE[plant.artId]?.waterCheck || 'custom';
  // Forced spring bulbs and oxalis can enter dormancy off-season. Their
  // leaves are a better guide than the calendar. A Guzmania tank also needs
  // checking year round, independently of soil moisture.
  const seasonFactor = COOL_SEASON_FACTORS[waterCheck]?.[season] ?? 1;
  const effTemp = plant.envTemp ?? null;
  const effHum = plant.envHumidity ?? null;
  const tempStatus = rangeStatus(effTemp, plant.tempMin, plant.tempMax, 3);
  const humStatus = rangeStatus(effHum, plant.humMin, plant.humMax, 10);
  let temp = 1;
  let hum = 1;
  let tempSource = null;
  let humSource = null;

  // Use each species' comfort range. Cold outdoor air and its relative
  // humidity say little about a heated room. In mild weather, permit only
  // small outdoor corrections, independently overridden by indoor readings.
  const mildOutside = Number.isFinite(weather?.temp) && weather.temp >= 18;
  if (effTemp != null) {
    tempSource = 'manual';
    if (tempStatus && effTemp > plant.tempMax) temp = 0.85;
    if (tempStatus && effTemp < plant.tempMin) temp = 1.2;
  } else if (mildOutside && plant.tempMax != null) {
    tempSource = 'weather';
    if (weather.temp > plant.tempMax) temp = 0.95;
  }
  if (effHum != null) {
    humSource = 'manual';
    if (humStatus && effHum < plant.humMin) hum = 0.9;
    if (humStatus && effHum > plant.humMax) hum = 1.1;
  } else if (mildOutside && Number.isFinite(weather.hum) && plant.humMin != null && plant.humMax != null) {
    humSource = 'weather';
    if (weather.hum < plant.humMin) hum = 0.95;
    if (weather.hum > plant.humMax) hum = 1.05;
  }
  const days = Math.round(plant.wateringIntervalDays * seasonFactor * temp * hum);
  const recommendedInterval = Math.max(1, Math.min(60, days));
  const activeInterval = plant.intervalMode === 'manual' && plant.manualInterval
    ? plant.manualInterval : recommendedInterval;
  return {
    effTemp, effHum, tempSource, humSource, tempStatus, humStatus,
    season, waterCheck, factors: { season: seasonFactor, temp, hum },
    recommendedInterval, activeInterval
  };
}

module.exports = { computePlant, wateringSeason };
