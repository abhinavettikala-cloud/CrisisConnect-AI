const BaseAgent = require('./baseAgent');
const { calculatePriorityBaseline, ALLOWED_PRIORITIES } = require('../utils/priorityCalculator');
const geminiService = require('../services/geminiService');

class EmergencyAssessmentAgent extends BaseAgent {
  constructor() {
    super('EmergencyAssessmentAgent', { maxRetries: 1, timeoutMs: 12000 });
  }

  async executeTask(input) {
    const disasterType = input.disasterType || 'other';
    const affectedPeople = Number(input.affectedPeople ?? input.affectedPopulation ?? 0);
    const requiredSupplies = Array.isArray(input.requiredSupplies) ? input.requiredSupplies : [];
    const description = input.description || input.notes || `${disasterType} emergency`;

    const baseline = calculatePriorityBaseline({
      disasterType,
      affectedPeople,
      requiredSupplies,
    });

    const review = await geminiService.reviewEmergencyPriority({
      disasterType,
      affectedPeople,
      requiredSupplies,
      description,
      baseline,
    });

    const finalPriority = ALLOWED_PRIORITIES.includes(review.priority)
      ? review.priority
      : baseline.priority;

    const warnings = [];
    if (review.usedFallback) {
      warnings.push('Gemini AI reasoning unavailable; deterministic priority baseline used.');
    }

    return {
      status: review.usedFallback ? 'partial' : 'success',
      data: {
        priority: finalPriority,
        baselinePriority: baseline.priority,
        severityScore: baseline.severityScore,
        breakdown: baseline.breakdown,
        reasoning: review.reasoning,
        recommendations: review.recommendations,
        usedFallback: review.usedFallback,
      },
      warnings,
      error: null,
    };
  }
}

module.exports = new EmergencyAssessmentAgent();
module.exports.EmergencyAssessmentAgent = EmergencyAssessmentAgent;
