import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';
import socketService from './socket';
import { haversineKm } from '../utils/geo';

export const agentService = {
  async getStatus() {
    if (isMockMode()) {
      await mockDelay(120);
      return mockEnvelope(mockStore.agents);
    }
    return api.get('/agents/status');
  },

  async getLogs() {
    if (isMockMode()) {
      await mockDelay(120);
      const allLogs = mockStore.agents
        .flatMap((agent) => agent.logs || [])
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      return mockEnvelope(allLogs);
    }
    return api.get('/agents/logs');
  },

  /**
   * Toggle simulated agent failure in mock mode so operators can verify honest failure handling (never false success).
   */
  toggleSimulatedFailure(agentId = 'AGT-ROUTE') {
    const agent = mockStore.agents.find((a) => a.agentId === agentId);
    if (!agent) return null;
    const now = new Date().toISOString();
    if (agent.status === 'Failed') {
      agent.status = 'Online';
      agent.errorMessage = null;
      agent.currentTask = 'Recovered — monitoring delivery corridors';
      agent.logs.unshift({
        id: `LOG-${Date.now()}`,
        agentId: agent.agentId,
        agentName: agent.name,
        timestamp: now,
        level: 'info',
        status: 'Success',
        requestId: 'SYSTEM',
        message: `${agent.name} recovered and reconnected to swarm bus.`,
      });
    } else {
      agent.status = 'Failed';
      agent.errorMessage = 'Upstream telemetry feed timeout (simulated fault). Manual intervention required.';
      agent.currentTask = 'Faulted — missing external hazard/routing feed';
      agent.logs.unshift({
        id: `LOG-${Date.now()}`,
        agentId: agent.agentId,
        agentName: agent.name,
        timestamp: now,
        level: 'error',
        status: 'Failed',
        requestId: 'SYSTEM',
        message: `FAILURE: ${agent.name} lost connection to corridor telemetry service. Missing: verified hazard feed.`,
      });
    }
    socketService.emitLocal('agentStatusUpdated', {
      agentId: agent.agentId,
      status: agent.status,
      errorMessage: agent.errorMessage,
      timestamp: now,
      isMock: true,
    });
    return agent;
  },

  async analyzeEmergency(requestId) {
    if (isMockMode()) {
      await mockDelay(550);
      const req = mockStore.requests.find((r) => r.requestId === requestId || r._id === requestId);
      if (!req) {
        return { success: false, data: null, error: 'Relief request not found.', isMock: true };
      }

      // Check if any required agent is currently Failed — NEVER show a false success state (Section 11)
      const failedAgents = mockStore.agents.filter((a) => a.status === 'Failed');
      if (failedAgents.length > 0) {
        const names = failedAgents.map((a) => a.name).join(', ');
        return {
          success: false,
          data: { failedAgents },
          error: `Swarm analysis halted: ${names} reported a Failed state. Missing required telemetry output. Restore failed agents in AI Agent Command Center before dispatching.`,
          isMock: true,
        };
      }

      // Find nearest operational warehouse
      const targetLat = req.coordinates?.lat ?? 26.1845;
      const targetLng = req.coordinates?.lng ?? 91.7458;
      const sortedWarehouses = [...mockStore.warehouses].sort((a, b) => {
        const da = haversineKm(targetLat, targetLng, a.location.lat, a.location.lng);
        const db = haversineKm(targetLat, targetLng, b.location.lat, b.location.lng);
        return da - db;
      });
      const chosenWarehouse = sortedWarehouses[0];
      const distKm = Math.max(
        4.2,
        Math.round(haversineKm(targetLat, targetLng, chosenWarehouse.location.lat, chosenWarehouse.location.lng) * 10) /
          10
      );

      // Find best available vehicle (prefer Amphibious for Flood)
      const availableVehicles = mockStore.vehicles.filter((v) => v.status === 'Available');
      const chosenVehicle =
        availableVehicles.find((v) =>
          req.disasterType === 'Flood' ? v.type.toLowerCase().includes('amphib') : true
        ) ||
        availableVehicles[0] ||
        mockStore.vehicles[0];

      const etaMinutes = Math.max(18, Math.min(95, Math.round(distKm * 2.2 + 12)));
      const now = new Date().toISOString();

      const steps = [
        {
          agentId: 'AGT-EMERGENCY',
          agentName: 'Emergency Assessment Agent',
          status: 'Success',
          summary: `Confirmed ${req.priority} priority for ${req.location} (${req.affectedPeople} affected, ${req.disasterType}).`,
        },
        {
          agentId: 'AGT-WEATHER',
          agentName: 'Weather Intelligence Agent',
          status: 'Success',
          summary: `Simulated weather check (Demo): active precipitation/wind advisory near ${req.location}.`,
        },
        {
          agentId: 'AGT-SUPPLY',
          agentName: 'Supply Allocation Agent',
          status: 'Success',
          summary: `Allocated ${req.requestedSupplies.foodPackets} food packets, ${req.requestedSupplies.waterBottles} water bottles, ${req.requestedSupplies.firstAidKits} first-aid kits from ${chosenWarehouse.warehouseId} (${chosenWarehouse.name}).`,
        },
        {
          agentId: 'AGT-VEHICLE',
          agentName: 'Vehicle Dispatch Agent',
          status: 'Success',
          summary: `Selected ${chosenVehicle.vehicleId} (${chosenVehicle.name}, ${chosenVehicle.fuelPercent}% fuel, ${chosenVehicle.capacityKg} kg cap).`,
        },
        {
          agentId: 'AGT-ROUTE',
          agentName: 'Route Optimization Agent',
          status: 'Success',
          summary: `Computed ${distKm} km corridor (ETA ${etaMinutes} min). Safety label: Unverified (no verified live road hazard feed connected).`,
        },
        {
          agentId: 'AGT-COORDINATOR',
          agentName: 'Swarm Coordinator Agent',
          status: 'Success',
          summary: 'Delivery proposal assembled and held at human approval gate.',
        },
      ];

      const plan = {
        planId: `PLN-${Date.now().toString().slice(-4)}`,
        requestId: req.requestId,
        emergencyId: req.emergencyId,
        warehouseId: chosenWarehouse.warehouseId,
        warehouseName: chosenWarehouse.name,
        vehicleId: chosenVehicle.vehicleId,
        vehicleName: chosenVehicle.name,
        vehicleType: chosenVehicle.type,
        distanceKm: distKm,
        etaMinutes,
        routeSafety: 'Unverified',
        routeNote:
          'No verified municipal road-hazard feed is connected in demo mode. Route is honestly labelled Unverified and requires human dispatch review.',
        supplies: { ...req.requestedSupplies },
        agentSteps: steps,
        generatedAt: now,
        awaitingApproval: true,
        isMock: true,
      };

      req.aiPlan = plan;
      req.updatedAt = now;

      // Append logs to agents
      steps.forEach((st) => {
        const ag = mockStore.agents.find((a) => a.agentId === st.agentId);
        if (ag) {
          ag.lastExecutionTime = now;
          ag.currentTask = st.summary;
          ag.recentDecisions = [st.summary, ...(ag.recentDecisions || [])].slice(0, 4);
          ag.logs.unshift({
            id: `LOG-${Date.now()}-${st.agentId}`,
            agentId: st.agentId,
            agentName: st.agentName,
            timestamp: now,
            level: st.agentId === 'AGT-ROUTE' ? 'warn' : 'info',
            status: 'Success',
            requestId: req.requestId,
            message: st.summary,
          });
        }
      });

      socketService.emitLocal('deliveryPlanGenerated', plan);
      return mockEnvelope(plan, 'AI swarm delivery plan generated (awaiting admin approval)');
    }
    return api.post('/agents/analyze-emergency', { requestId });
  },

  async coordinateDelivery(payload) {
    if (isMockMode()) {
      return this.analyzeEmergency(payload.requestId);
    }
    return api.post('/agents/coordinate-delivery', payload);
  },

  async approveDelivery({ requestId, approved, adminName = 'Ops Admin', reason = '' }) {
    if (isMockMode()) {
      await mockDelay(250);
      const req = mockStore.requests.find((r) => r.requestId === requestId || r._id === requestId);
      if (!req || !req.aiPlan) {
        return { success: false, data: null, error: 'No generated delivery plan found for this request.', isMock: true };
      }
      const now = new Date().toISOString();

      if (!approved) {
        req.aiPlan = { ...req.aiPlan, rejected: true, rejectionReason: reason || 'Rejected by administrator', awaitingApproval: false };
        req.updatedAt = now;
        const coord = mockStore.agents.find((a) => a.agentId === 'AGT-COORDINATOR');
        if (coord) {
          coord.logs.unshift({
            id: `LOG-${Date.now()}`,
            agentId: coord.agentId,
            agentName: coord.name,
            timestamp: now,
            level: 'warn',
            status: 'Success',
            requestId: req.requestId,
            message: `Administrator rejected proposed delivery plan ${req.aiPlan.planId}. Reason: ${reason || 'Manual hold'}.`,
          });
        }
        return mockEnvelope({ request: req, rejected: true }, 'Delivery plan rejected by administrator');
      }

      // Admin APPROVED dispatch! Create live delivery, assign vehicle, reserve stock, update request
      const plan = req.aiPlan;
      const wh = mockStore.warehouses.find((w) => w.warehouseId === plan.warehouseId) || mockStore.warehouses[0];
      const veh = mockStore.vehicles.find((v) => v.vehicleId === plan.vehicleId);
      const nextDelNum = 3001 + mockStore.deliveries.length;
      const deliveryId = `DEL-${nextDelNum}`;

      const destLat = req.coordinates?.lat ?? 26.1845;
      const destLng = req.coordinates?.lng ?? 91.7458;
      const origLat = wh.location.lat;
      const origLng = wh.location.lng;

      const newDelivery = {
        _id: `mock-del-${Date.now()}`,
        deliveryId,
        requestId: req.requestId,
        emergencyId: req.emergencyId,
        vehicleId: plan.vehicleId,
        warehouseId: plan.warehouseId,
        origin: { name: wh.name, lat: origLat, lng: origLng },
        destination: { name: req.location, lat: destLat, lng: destLng },
        currentPosition: {
          lat: origLat + (destLat - origLat) * 0.15,
          lng: origLng + (destLng - origLng) * 0.15,
        },
        supplies: [
          { item: 'Food Packets', quantity: req.requestedSupplies.foodPackets },
          { item: 'Drinking Water', quantity: req.requestedSupplies.waterBottles },
          { item: 'First-Aid Kits', quantity: req.requestedSupplies.firstAidKits },
        ],
        etaMinutes: plan.etaMinutes,
        progressPercent: 15,
        deliveryStatus: 'In Transit',
        routeSafety: plan.routeSafety || 'Unverified',
        routeWaypoints: [
          [origLat, origLng],
          [origLat + (destLat - origLat) * 0.5, origLng + (destLng - origLng) * 0.5 + 0.012],
          [destLat, destLng],
        ],
        approvedBy: adminName,
        statusHistory: [
          { status: 'Plan Generated', timestamp: plan.generatedAt, note: `AI swarm proposed dispatch from ${plan.warehouseId}.` },
          { status: 'Approved', timestamp: now, note: `Approved by ${adminName} via confirmation gate.` },
          { status: 'In Transit', timestamp: now, note: `Dispatched ${plan.vehicleId} (${plan.vehicleName}).` },
        ],
        isMock: true,
      };

      mockStore.deliveries.unshift(newDelivery);

      req.status = 'In Progress';
      req.aiPlan = { ...plan, awaitingApproval: false, approvedBy: adminName, approvedAt: now, deliveryId };
      req.updatedAt = now;

      if (veh) {
        veh.status = 'On the Way';
        veh.assignedDeliveryId = deliveryId;
        veh.currentLoadKg = Math.min(
          veh.capacityKg,
          Math.round(
            req.requestedSupplies.foodPackets * 1.2 +
              req.requestedSupplies.waterBottles * 1.0 +
              req.requestedSupplies.firstAidKits * 2.5
          )
        );
      }

      // Reserve matching supplies at chosen warehouse
      mockStore.supplies.forEach((sup) => {
        if (sup.warehouseId !== plan.warehouseId) return;
        if (sup.category === 'Food Packets') {
          const qty = Math.min(sup.availableQuantity, req.requestedSupplies.foodPackets);
          sup.availableQuantity -= qty;
          sup.reservedQuantity += qty;
        } else if (sup.category === 'Drinking Water') {
          const qty = Math.min(sup.availableQuantity, req.requestedSupplies.waterBottles);
          sup.availableQuantity -= qty;
          sup.reservedQuantity += qty;
        } else if (sup.category === 'First-Aid Kits') {
          const qty = Math.min(sup.availableQuantity, req.requestedSupplies.firstAidKits);
          sup.availableQuantity -= qty;
          sup.reservedQuantity += qty;
        }
      });

      const delAgent = mockStore.agents.find((a) => a.agentId === 'AGT-DELIVERY');
      if (delAgent) {
        delAgent.lastExecutionTime = now;
        delAgent.currentTask = `Tracking newly approved dispatch ${deliveryId} to ${req.location}`;
        delAgent.logs.unshift({
          id: `LOG-${Date.now()}-DEL`,
          agentId: delAgent.agentId,
          agentName: delAgent.name,
          timestamp: now,
          level: 'info',
          status: 'Success',
          requestId: req.requestId,
          message: `Dispatch approved by ${adminName}. Created ${deliveryId} with ${plan.vehicleId}; ETA ${plan.etaMinutes} min.`,
        });
      }

      const alert = {
        alertId: `ALT-${mockStore.alerts.length + 1}`,
        severity: 'Low',
        category: 'Delivery',
        title: `Dispatch Approved — ${deliveryId}`,
        message: `${plan.vehicleId} dispatched from ${plan.warehouseId} to ${req.location} (Route: ${plan.routeSafety}).`,
        relatedId: deliveryId,
        timestamp: now,
        read: false,
        isMock: true,
      };
      mockStore.alerts.unshift(alert);

      socketService.emitLocal('deliveryApproved', newDelivery);
      socketService.emitLocal('deliveryStarted', newDelivery);
      socketService.emitLocal('newAlert', alert);

      return mockEnvelope({ request: req, delivery: newDelivery }, `Dispatch approved (${deliveryId})`);
    }
    return api.post('/agents/approve-delivery', { requestId, approved, adminName, reason });
  },
};

export default agentService;
