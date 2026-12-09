const axios = require('axios');
const env = require('../config/env');

function computeWeatherRisk(rainfallMmHr, windKmh) {
  const rain = Number(rainfallMmHr) || 0;
  const wind = Number(windKmh) || 0;

  if (rain >= 50 || wind >= 75) return 'Critical';
  if (rain >= 25 || wind >= 50) return 'High';
  if (rain >= 10 || wind >= 30) return 'Medium';
  return 'Low';
}

async function fetchWeatherForLocation(lat, lng) {
  const fetchedAt = new Date().toISOString();
  try {
    const response = await axios.get(env.openMeteoUrl, {
      params: {
        latitude: lat,
        longitude: lng,
        current: 'temperature_2m,precipitation,rain,wind_speed_10m,weather_code',
        timezone: 'auto',
      },
      timeout: 5000,
    });

    const current = response.data?.current || {};
    const temperatureC = current.temperature_2m ?? null;
    const rainfallMmHr = current.rain ?? current.precipitation ?? 0;
    const windKmh = current.wind_speed_10m ?? 0;
    const weatherCode = current.weather_code ?? null;
    const riskLevel = computeWeatherRisk(rainfallMmHr, windKmh);

    return {
      available: true,
      source: 'Open-Meteo API',
      fetchedAt,
      temperatureC,
      rainfallMmHr,
      windKmh,
      weatherCode,
      riskLevel,
      warnings: [],
    };
  } catch (err) {
    return {
      available: false,
      source: 'Open-Meteo API (unavailable)',
      fetchedAt,
      temperatureC: null,
      rainfallMmHr: null,
      windKmh: null,
      weatherCode: null,
      riskLevel: 'Unknown',
      warnings: [`Open-Meteo API unreachable: ${err.message}`],
    };
  }
}

module.exports = {
  computeWeatherRisk,
  fetchWeatherForLocation,
};
