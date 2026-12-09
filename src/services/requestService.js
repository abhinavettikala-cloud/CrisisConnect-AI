import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';
import socketService from './socket';

export const requestService = {
  async getAll() {
    if (isMockMode()) {
      await mockDelay();
      return mockEnvelope(mockStore.requests);
    }
    return api.get('/requests');
  },

  async getById(id) {
    if (isMockMode()) {
      await mockDelay(100);
      const found = mockStore.requests.find((r) => r.requestId === id || r._id === id);
      if (!found) return { success: false, data: null, error: 'Request not found', isMock: true };
      return mockEnvelope(found);
    }
    return api.get(`/requests/${id}`);
  },

  async create(payload) {
    if (isMockMode()) {
      await mockDelay(160);
      const nextReqNum = 2001 + mockStore.requests.length;
      const nextEmgNum = 1001 + mockStore.emergencies.length;
      const emergencyId = payload.emergencyId || `EMG-${nextEmgNum}`;

      if (!payload.emergencyId) {
        mockStore.emergencies.unshift({
          _id: `mock-emg-${Date.now()}`,
          emergencyId,
          title: `${payload.location} ${payload.disasterType}`,
          disasterType: payload.disasterType,
          location: {
            name: payload.location,
            region: 'Active Response Sector',
            lat: Number(payload.lat) || 26.19 + (Math.random() - 0.5) * 0.08,
            lng: Number(payload.lng) || 91.75 + (Math.random() - 0.5) * 0.08,
          },
          affectedPeople: Number(payload.affectedPeople),
          priority: payload.priority,
          status: 'Active',
          severityScore: payload.priority === 'Critical' ? 92 : payload.priority === 'High' ? 78 : 54,
          description: payload.notes || `Relief request registered for ${payload.affectedPeople} affected people.`,
          weatherSummary: 'Simulated weather telemetry (Demo)',
          reportedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isMock: true,
        });
      }

      const item = {
        _id: `mock-req-${Date.now()}`,
        requestId: `REQ-${nextReqNum}`,
        emergencyId,
        location: payload.location,
        coordinates: {
          lat: Number(payload.lat) || 26.19,
          lng: Number(payload.lng) || 91.75,
        },
        disasterType: payload.disasterType,
        affectedPeople: Number(payload.affectedPeople),
        requestedSupplies: {
          foodPackets: Number(payload.foodPackets) || 0,
          waterBottles: Number(payload.waterBottles) || 0,
          firstAidKits: Number(payload.firstAidKits) || 0,
        },
        priority: payload.priority,
        status: 'Pending',
        notes: payload.notes || '',
        aiPlan: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isMock: true,
      };
      mockStore.requests.unshift(item);

      const alert = {
        alertId: `ALT-${mockStore.alerts.length + 1}`,
        severity: item.priority,
        category: 'Emergency',
        title: `New Relief Request ${item.requestId} — ${item.location}`,
        message: `${item.affectedPeople} affected (${item.disasterType}). Ready for AI agent swarm analysis.`,
        relatedId: item.requestId,
        timestamp: new Date().toISOString(),
        read: false,
        isMock: true,
      };
      mockStore.alerts.unshift(alert);

      socketService.emitLocal('emergencyCreated', item);
      socketService.emitLocal('newAlert', alert);
      return mockEnvelope(item, 'Relief request registered (Demo)');
    }
    return api.post('/requests', payload);
  },

  async update(id, payload) {
    if (isMockMode()) {
      await mockDelay(140);
      const idx = mockStore.requests.findIndex((r) => r.requestId === id || r._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Request not found', isMock: true };
      const updated = {
        ...mockStore.requests[idx],
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      mockStore.requests[idx] = updated;
      return mockEnvelope(updated, 'Request updated (Demo)');
    }
    return api.put(`/requests/${id}`, payload);
  },
};

export default requestService;
