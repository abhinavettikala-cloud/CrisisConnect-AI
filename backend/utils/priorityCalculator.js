const ALLOWED_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

const DISASTER_WEIGHTS = {
  earthquake: 35,
  cyclone: 32,
  flood: 28,
  landslide: 26,
  other: 18,
};

function calculatePriorityBaseline({ disasterType = 'other', affectedPeople = 0, requiredSupplies = [] }) {
  const normalizedType = String(disasterType || 'other').toLowerCase();
  const typeWeight = DISASTER_WEIGHTS[normalizedType] ?? DISASTER_WEIGHTS.other;

  const pop = Math.max(0, Number(affectedPeople) || 0);
  let popScore = 10;
  if (pop >= 500) popScore = 40;
  else if (pop >= 250) popScore = 30;
  else if (pop >= 100) popScore = 20;
  else if (pop >= 30) popScore = 15;

  const list = Array.isArray(requiredSupplies) ? requiredSupplies : [];
  const totalQty = list.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
  const hasMedical = list.some(
    (item) =>
      ['medicine', 'first-aid'].includes(String(item.category || '').toLowerCase()) &&
      Number(item.quantity) > 0
  );

  let supplyScore = 5;
  if (totalQty >= 500) supplyScore = 20;
  else if (totalQty >= 200) supplyScore = 14;
  else if (totalQty >= 50) supplyScore = 9;
  if (hasMedical) supplyScore += 5;

  const severityScore = Math.min(100, typeWeight + popScore + supplyScore);

  let priority = 'Low';
  if (severityScore >= 75 || pop >= 450) {
    priority = 'Critical';
  } else if (severityScore >= 55 || pop >= 150) {
    priority = 'High';
  } else if (severityScore >= 35 || pop >= 40) {
    priority = 'Medium';
  }

  return {
    priority,
    severityScore,
    breakdown: {
      typeWeight,
      popScore,
      supplyScore,
      affectedPeople: pop,
      totalRequestedUnits: totalQty,
    },
  };
}

module.exports = {
  ALLOWED_PRIORITIES,
  calculatePriorityBaseline,
};
