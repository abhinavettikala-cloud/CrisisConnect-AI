const BaseAgent = require('./baseAgent');
const weatherService = require('../services/weatherService');
const geminiService = require('../services/geminiService');

class WeatherAgent extends BaseAgent {
  constructor() {
    super('WeatherAgent', { maxRetries: 1, timeoutMs: 10000 });
  }

  async executeTask(input) {
    const lat = Number(input.lat ?? input.location?.lat ?? 26.1845);
    const lng = Number(input.lng ?? input.location?.lng ?? 91.7458);
    const locationName = input.locationName || input.location?.name || 'Emergency Sector';

    const weather = await weatherService.fetchWeatherForLocation(lat, lng);
    const warnings = [...(weather.warnings || [])];

    if (!weather.available) {
      return {
        status: 'partial',
        data: {
          available: false,
          source: weather.source,
          fetchedAt: weather.fetchedAt,
          riskLevel: 'Unknown',
          summary: `Live weather data unavailable for ${locationName}.`,
        },
        warnings,
        error: null,
      };
    }

    const aiSummary = await geminiService.summarizeWeather(weather, locationName);
    if (aiSummary.usedFallback) {
      warnings.push('AI weather summary unavailable; deterministic threshold summary used.');
    }

    return {
      status: 'success',
      data: {
        available: true,
        source: weather.source,
        fetchedAt: weather.fetchedAt,
        temperatureC: weather.temperatureC,
        rainfallMmHr: weather.rainfallMmHr,
        windKmh: weather.windKmh,
        riskLevel: weather.riskLevel,
        summary: aiSummary.summary,
      },
      warnings,
      error: null,
    };
  }
}

module.exports = new WeatherAgent();
module.exports.WeatherAgent = WeatherAgent;
