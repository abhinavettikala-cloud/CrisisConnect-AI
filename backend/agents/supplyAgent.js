const BaseAgent = require('./baseAgent');
const inventoryService = require('../services/inventoryService');

class SupplyAgent extends BaseAgent {
  constructor() {
    super('SupplyAgent', { maxRetries: 1, timeoutMs: 10000 });
  }

  async executeTask(input) {
    const requiredSupplies = Array.isArray(input.requiredSupplies) ? input.requiredSupplies : [];
    const targetLocation = {
      lat: Number(input.lat ?? input.location?.lat ?? 26.1845),
      lng: Number(input.lng ?? input.location?.lng ?? 91.7458),
    };

    if (requiredSupplies.length === 0) {
      return {
        status: 'failed',
        data: { allocations: [], shortages: [], fullyFulfilled: false },
        warnings: [],
        error: 'No required supplies specified in relief request.',
      };
    }

    const plan = await inventoryService.planSupplyAllocation(requiredSupplies, targetLocation);

    if (!plan.fullyFulfilled) {
      const shortageDesc = plan.shortages
        .map((s) => `${s.category} (short by ${s.shortageQuantity})`)
        .join(', ');
      return {
        status: 'failed',
        data: plan,
        warnings: [`Insufficient stock for: ${shortageDesc}`],
        error: `Supply shortage: ${shortageDesc}`,
      };
    }

    return {
      status: 'success',
      data: plan,
      warnings: [],
      error: null,
    };
  }
}

module.exports = new SupplyAgent();
module.exports.SupplyAgent = SupplyAgent;
