// services/aqiService.js — AQI monitoring for GigShield parametric triggers

const axios = require('axios');
const { TRIGGER_THRESHOLDS } = require('../utils/constants');

// Using OpenWeather Air Pollution API
const OPENWEATHER_AIR_BASE = 'https://api.openweathermap.org/data/2.5/air_pollution';

/**
 * getAQIForZone — Fetches current AQI data for a zone.
 * AQI is reported on a 1-5 scale by OpenWeather.
 * We convert components to an approximate AQI value.
 *
 * @param {number} lat
 * @param {number} lon
 * @returns {Object} { aqiIndex, pm25, pm10, aqiValue }
 */
const getAQIForZone = async (lat, lon) => {
  const { data } = await axios.get(OPENWEATHER_AIR_BASE, {
    params: { lat, lon, appid: process.env.OPENWEATHER_API_KEY },
  });

  const components = data.list[0].components;
  const aqiIndex   = data.list[0].main.aqi; // 1(Good) to 5(Very Poor)

  // Approximate AQI value from PM2.5 (Indian AQI scale)
  const aqiValue = Math.round(components.pm2_5 * 10);

  return {
    aqiIndex,
    aqiValue,
    pm25: components.pm2_5,
    pm10: components.pm10,
  };
};

/**
 * checkAQITrigger — Returns true if AQI value is hazardous (≥400 on Indian scale).
 * @param {number} aqiValue
 * @returns {boolean}
 */
const checkAQITrigger = (aqiValue) => aqiValue >= TRIGGER_THRESHOLDS.AQI_HAZARDOUS;

module.exports = { getAQIForZone, checkAQITrigger };
