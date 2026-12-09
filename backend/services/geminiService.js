const { getGeminiModel, isGeminiConfigured } = require('../config/gemini');

const GEMINI_TIMEOUT_MS = 12000;

async function callGeminiJson(prompt) {
  if (!isGeminiConfigured()) {
    return { available: false, usedFallback: true, data: null, error: 'GEMINI_API_KEY not configured' };
  }

  const model = getGeminiModel();
  if (!model) {
    return { available: false, usedFallback: true, data: null, error: 'Gemini model unavailable' };
  }

  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Gemini request timed out')), GEMINI_TIMEOUT_MS)
    );
    const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
    const text = result?.response?.text?.();
    if (!text) {
      throw new Error('Empty response from Gemini');
    }
    const parsed = JSON.parse(text);
    return { available: true, usedFallback: false, data: parsed, error: null };
  } catch (err) {
    return {
      available: false,
      usedFallback: true,
      data: null,
      error: err.message || 'Gemini call failed',
    };
  }
}

async function summarizeWeather(weatherData, locationName) {
  if (!weatherData?.available) {
    return {
      usedFallback: true,
      summary: `Weather telemetry unavailable for ${locationName}; proceed with caution.`,
    };
  }

  const prompt = `You are a disaster logistics weather analyst. Return JSON with key "summary" (one concise sentence, max 35 words).
Location: ${locationName}
Temperature C: ${weatherData.temperatureC}
Rainfall mm/hr: ${weatherData.rainfallMmHr}
Wind km/h: ${weatherData.windKmh}
Deterministic Risk Level: ${weatherData.riskLevel}`;

  const res = await callGeminiJson(prompt);
  if (res.available && res.data?.summary) {
    return { usedFallback: false, summary: String(res.data.summary) };
  }

  return {
    usedFallback: true,
    summary: `Weather at ${locationName}: ${weatherData.riskLevel} risk (rain ${weatherData.rainfallMmHr} mm/hr, wind ${weatherData.windKmh} km/h).`,
  };
}

async function reviewEmergencyPriority({ disasterType, affectedPeople, requiredSupplies, description, baseline }) {
  const prompt = `You are an emergency triage officer. Review this disaster request and return JSON with keys:
- "priority": one of ["Critical", "High", "Medium", "Low"]
- "reasoning": concise 1-2 sentence rationale
- "recommendations": array of 2-3 short actionable strings
Input:
Disaster: ${disasterType}
Affected People: ${affectedPeople}
Supplies: ${JSON.stringify(requiredSupplies)}
Description: ${description}
Deterministic Baseline: ${baseline.priority} (score ${baseline.severityScore}/100)`;

  const res = await callGeminiJson(prompt);
  const allowed = ['Critical', 'High', 'Medium', 'Low'];
  if (res.available && res.data && allowed.includes(res.data.priority)) {
    return {
      usedFallback: false,
      priority: res.data.priority,
      reasoning: String(res.data.reasoning || ''),
      recommendations: Array.isArray(res.data.recommendations) ? res.data.recommendations.map(String) : [],
    };
  }

  return {
    usedFallback: true,
    priority: baseline.priority,
    reasoning: `Deterministic triage assigned ${baseline.priority} (score ${baseline.severityScore}/100) for ${affectedPeople} affected by ${disasterType}. AI reasoning unavailable.`,
    recommendations: [
      'Dispatch nearest available supply convoy upon admin approval.',
      'Verify local corridor access and shelter readiness.',
    ],
  };
}

async function generatePlanNarrative(planContext) {
  const prompt = `You are a disaster supply chain coordinator. Summarize this delivery plan in JSON with keys:
- "summary": 2 sentences max describing warehouse, vehicle, supplies, and readiness.
- "riskNotes": array of 1-3 short risk notes based strictly on the provided facts (never invent weather or road safety).
Facts: ${JSON.stringify(planContext)}`;

  const res = await callGeminiJson(prompt);
  if (res.available && res.data?.summary) {
    return {
      usedFallback: false,
      summary: String(res.data.summary),
      riskNotes: Array.isArray(res.data.riskNotes) ? res.data.riskNotes.map(String) : [],
    };
  }

  return {
    usedFallback: true,
    summary: `Plan readiness: ${planContext.readiness}. ${planContext.allocations?.length || 0} warehouse allocation(s), ${planContext.vehicles?.length || 0} vehicle(s) selected. AI narrative unavailable (deterministic summary).`,
    riskNotes: planContext.blockingReasons?.length
      ? planContext.blockingReasons
      : ['Route is Unverified until live road-hazard telemetry or field confirmation is received.'],
  };
}

module.exports = {
  callGeminiJson,
  summarizeWeather,
  reviewEmergencyPriority,
  generatePlanNarrative,
};
