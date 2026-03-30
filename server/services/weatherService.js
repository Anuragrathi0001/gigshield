// server/services/weatherService.js — GigShield Weather & AQI Monitoring
// Fetches real weather data via OpenWeatherMap. Falls back to mock data if
// API key is missing or request fails (safe for development/testing).

const axios = require('axios');

// ─── Mock data used when API key is absent or API call fails ──────────────────
const MOCK_WEATHER = {
  rainMmPerHr: 22,
  tempCelsius:  44,
  aqi:         420,
  condition:   'Heavy Rain',
  source:      'mock',
};

/**
 * getWeatherForZone — Fetches current weather and AQI for a zone's city.
 * Uses OpenWeatherMap Current Weather API + Air Pollution API (both free tier).
 *
 * @param {Object} zone - Zone document (must have .city field)
 * @returns {Object} { rainMmPerHr, tempCelsius, aqi, condition, source }
 */
const getWeatherForZone = async (zone) => {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  // Return mock if no API key is configured
  if (!apiKey) {
    console.log(`🌦️  [weatherService] No API key — using mock data for zone: ${zone.name}`);
    return { ...MOCK_WEATHER };
  }

  try {
    const city = encodeURIComponent(zone.city);

    // ── Fetch current weather ──
    const weatherRes = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`,
      { timeout: 5000 }
    );
    const w = weatherRes.data;

    // Rain volume is in mm/3h in OWM, convert to mm/hr
    const rain3h     = w.rain?.['3h'] || w.rain?.['1h'] || 0;
    const rainMmPerHr = parseFloat((rain3h / 3).toFixed(2));
    const tempCelsius = w.main?.temp || 0;
    const condition   = w.weather?.[0]?.description || 'clear';

    // ── Fetch AQI (uses lat/lon from weather response) ──
    const { lat, lon } = w.coord;
    const aqiRes = await axios.get(
      `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`,
      { timeout: 5000 }
    );
    // OWM AQI index 1–5 → map to approximate real AQI (1=Good~25, 5=Hazardous~500)
    const aqiIndex = aqiRes.data?.list?.[0]?.main?.aqi || 1;
    const aqiMap   = { 1: 25, 2: 75, 3: 150, 4: 250, 5: 420 };
    const aqi      = aqiMap[aqiIndex] || 25;

    return { rainMmPerHr, tempCelsius, aqi, condition, source: 'openweather' };
  } catch (err) {
    console.warn(`⚠️  [weatherService] API error for "${zone.city}": ${err.message} — using mock`);
    return { ...MOCK_WEATHER, source: 'mock-fallback' };
  }
};

/**
 * evaluateTriggers — Checks weather data against zone-specific thresholds.
 * Returns an array of triggered type strings (can be multiple simultaneously).
 *
 * Thresholds (from zone.triggerThresholds):
 *   heavy_rain   → rainMmPerHr >= zone.triggerThresholds.rainMmPerHr (default 20)
 *   extreme_heat → tempCelsius >= zone.triggerThresholds.heatCelsius  (default 43)
 *   severe_aqi   → aqi         >= zone.triggerThresholds.aqiSevere   (default 400)
 *
 * @param {Object} weatherData - Output of getWeatherForZone()
 * @param {Object} zone        - Zone document with triggerThresholds
 * @returns {string[]} Array of triggered type strings (empty if none)
 */
const evaluateTriggers = (weatherData, zone) => {
  const triggered = [];
  const thresholds = zone.triggerThresholds || {};

  const rainThreshold = thresholds.rainMmPerHr ?? 20;
  const heatThreshold = thresholds.heatCelsius ?? 43;
  const aqiThreshold  = thresholds.aqiSevere   ?? 400;

  if (weatherData.rainMmPerHr >= rainThreshold) {
    triggered.push('heavy_rain');
    console.log(`🌧️  [weatherService] TRIGGER: heavy_rain (${weatherData.rainMmPerHr}mm/hr >= ${rainThreshold}) in ${zone.name}`);
  }

  if (weatherData.tempCelsius >= heatThreshold) {
    triggered.push('extreme_heat');
    console.log(`🌡️  [weatherService] TRIGGER: extreme_heat (${weatherData.tempCelsius}°C >= ${heatThreshold}) in ${zone.name}`);
  }

  if (weatherData.aqi >= aqiThreshold) {
    triggered.push('severe_aqi');
    console.log(`😷 [weatherService] TRIGGER: severe_aqi (AQI ${weatherData.aqi} >= ${aqiThreshold}) in ${zone.name}`);
  }

  return triggered;
};

module.exports = { getWeatherForZone, evaluateTriggers };
