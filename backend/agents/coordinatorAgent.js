const BaseAgent = require('./baseAgent');
const geminiService = require('../services/geminiService');

class CoordinatorAgent extends BaseAgent {
  constructor() {
    super('CoordinatorAgent', { maxRetries: 1, timeoutMs: 12000 });
  }

  async executeTask(input) {
    const {
      reliefRequest,
      emergencyResult,
      weatherResult,
      supplyResult,
      vehicleResult,
      routeResult,
      deliveryPlanResult,
    } = input;

    const blockingReasons = [];
    const warnings = [];

    if (!emergencyResult || emergencyResult.status === 'failed') {
      blockingReasons.push(emergencyResult?.error || 'EmergencyAssessmentAgent failed.');
    } else if (emergencyResult.warnings?.length) {
      warnings.push(...emergencyResult.warnings);
    }

    if (!weatherResult || weatherResult.status === 'failed') {
      warnings.push('Weather telemetry failed; proceeding with caution.');
    } else if (weatherResult.warnings?.length) {
      warnings.push(...weatherResult.warnings);
    }

    if (!supplyResult || supplyResult.status === 'failed') {
      blockingReasons.push(supplyResult?.error || 'SupplyAgent failed to allocate required supplies.');
    }

    if (!vehicleResult || vehicleResult.status === 'failed') {
      blockingReasons.push(vehicleResult?.error || 'VehicleAgent failed to assign available vehicles.');
    } else if (vehicleResult.warnings?.length) {
      warnings.push(...vehicleResult.warnings);
    }

    if (routeResult?.warnings?.length) {
      warnings.push(...routeResult.warnings);
    }

    let readiness = 'ready_for_approval';
    if (blockingReasons.length > 0) {
      readiness = 'blocked';
    } else if (routeResult?.data?.estimated) {
      readiness = 'ready_for_approval';
      warnings.push('Route uses straight-line estimate (OSRM unavailable); review before approval.');
    }

    const planContext = {
      requestId: reliefRequest.requestId,
      location: reliefRequest.location?.name,
      priority: emergencyResult?.data?.priority || reliefRequest.priority,
      readiness,
      blockingReasons,
      allocations: (supplyResult?.data?.allocations || []).map((a) => ({
        category: a.category,
        quantity: a.quantity,
        warehouse: a.warehouseName,
      })),
      shortages: supplyResult?.data?.shortages || [],
      vehicles: (vehicleResult?.data?.vehicles || []).map((v) => ({
        vehicleId: v.vehicleId,
        type: v.vehicleType,
        assignedLoad: v.assignedLoad,
      })),
      route: routeResult?.data
        ? {
            distanceKm: routeResult.data.distanceKm,
            durationMin: routeResult.data.durationMin,
            verified: routeResult.data.verified,
            estimated: routeResult.data.estimated,
          }
        : null,
      weather: weatherResult?.data
        ? {
            available: weatherResult.data.available,
            riskLevel: weatherResult.data.riskLevel,
            source: weatherResult.data.source,
          }
        : null,
    };

    const narrative = await geminiService.generatePlanNarrative(planContext);
    if (narrative.usedFallback) {
      warnings.push('AI coordinator narrative unavailable; deterministic plan summary generated.');
    }

    const finalPlan = {
      requestId: reliefRequest.requestId,
      reliefRequestObjectId: reliefRequest._id,
      readiness,
      blockingReasons,
      priority: emergencyResult?.data?.priority || reliefRequest.priority,
      severityScore: emergencyResult?.data?.severityScore ?? null,
      recommendations: emergencyResult?.data?.recommendations || [],
      weather: weatherResult?.data || { available: false, source: 'unavailable', fetchedAt: new Date().toISOString() },
      warehouse: supplyResult?.data?.primaryWarehouse || null,
      allocations: supplyResult?.data?.allocations || [],
      shortages: supplyResult?.data?.shortages || [],
      totalWeightKg: supplyResult?.data?.totalWeightKg || 0,
      vehicles: vehicleResult?.data?.vehicles || [],
      route: routeResult?.data || null,
      deliveryDraft: deliveryPlanResult?.data || null,
      summary: narrative.summary,
      riskNotes: narrative.riskNotes,
      warnings: [...new Set(warnings)],
      awaitingApproval: readiness === 'ready_for_approval',
      generatedAt: new Date().toISOString(),
    };

    return {
      status: readiness === 'blocked' ? 'failed' : 'success',
      data: finalPlan,
      warnings: finalPlan.warnings,
      error: readiness === 'blocked' ? blockingReasons.join('; ') : null,
    };
  }
}

module.exports = new CoordinatorAgent();
module.exports.CoordinatorAgent = CoordinatorAgent;
