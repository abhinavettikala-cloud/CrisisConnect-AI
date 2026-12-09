import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';

export const dashboardService = {
  async getStats() {
    if (isMockMode()) {
      await mockDelay(120);
      const activeEmergencies = mockStore.emergencies.filter((e) => e.status !== 'Completed').length;
      const criticalAlerts = mockStore.alerts.filter((a) => a.severity === 'Critical').length;
      const availableVehicles = mockStore.vehicles.filter((v) => v.status === 'Available').length;
      const totalReliefSupplies = mockStore.supplies.reduce((acc, s) => acc + (s.availableQuantity || 0), 0);
      const pendingRequests = mockStore.requests.filter((r) => r.status === 'Pending').length;
      const activeDeliveries = mockStore.deliveries.filter(
        (d) => d.deliveryStatus === 'In Transit' || d.deliveryStatus === 'Approved'
      ).length;

      // Aggregate emergency distribution by disasterType
      const distMap = {};
      mockStore.emergencies.forEach((e) => {
        distMap[e.disasterType] = (distMap[e.disasterType] || 0) + 1;
      });
      const emergencyDistribution = Object.entries(distMap).map(([type, count]) => ({ type, count }));

      // Aggregate supply inventory by category
      const supMap = {};
      mockStore.supplies.forEach((s) => {
        if (!supMap[s.category]) {
          supMap[s.category] = { category: s.category, available: 0, reserved: 0, distributed: 0 };
        }
        supMap[s.category].available += s.availableQuantity;
        supMap[s.category].reserved += s.reservedQuantity;
        supMap[s.category].distributed += s.distributedQuantity;
      });
      const supplyInventory = Object.values(supMap);

      const weather = {
        region: 'Assam Valley Basin (Primary Active Zone)',
        condition: 'Heavy Monsoon Rain',
        temperatureC: 24,
        rainfallMmHr: 48,
        windKmh: 42,
        visibilityKm: 1.8,
        riskLevel: 'High',
        source: 'Simulated Weather Feed (Demo)',
        fetchedAt: mockStore.weatherUpdatedAt,
        isMock: true,
      };

      const recommendations = [
        {
          id: 'REC-01',
          priority: 'Critical',
          title: 'Run AI Swarm Analysis on REQ-2001 (Riverbend Village)',
          detail: '500 residents need 200 food packets, 500 water bottles, and 50 first-aid kits. VEH-01 Amphibian Rover is standing by at WH-01.',
          actionPath: '/app/emergencies',
        },
        {
          id: 'REC-02',
          priority: 'High',
          title: 'Replenish Trauma First-Aid Kits at WH-04',
          detail: 'Stock at Sierra West Relief Staging dropped to 85 kits (below 150 safety threshold).',
          actionPath: '/app/supplies',
        },
        {
          id: 'REC-03',
          priority: 'Medium',
          title: 'Verify Road Clearance on Active Flood Corridors',
          detail: 'No verified live hazard sensor feed connected; confirm elevated bypass clearance before releasing convoys.',
          actionPath: '/app/map',
        },
      ];

      return mockEnvelope({
        kpis: {
          activeEmergencies,
          criticalAlerts,
          availableVehicles,
          totalReliefSupplies,
          pendingRequests,
          activeDeliveries,
        },
        emergencyDistribution,
        supplyInventory,
        weather,
        recommendations,
      });
    }
    return api.get('/dashboard/stats');
  },

  async getActivities() {
    if (isMockMode()) {
      await mockDelay(100);
      return mockEnvelope({
        recentRequests: mockStore.requests.slice(0, 5),
        recentDeliveries: mockStore.deliveries.slice(0, 5),
      });
    }
    return api.get('/dashboard/activities');
  },

  async getAlerts() {
    if (isMockMode()) {
      await mockDelay(100);
      return mockEnvelope(mockStore.alerts);
    }
    return api.get('/dashboard/alerts');
  },

  async markAlertRead(alertId) {
    if (isMockMode()) {
      const target = mockStore.alerts.find((a) => a.alertId === alertId);
      if (target) target.read = true;
      return mockEnvelope(mockStore.alerts);
    }
    return api.get('/dashboard/alerts');
  },
};

export default dashboardService;
