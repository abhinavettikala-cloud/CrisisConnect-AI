import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';
import socketService from './socket';

export const emergencyService = {
  async getAll() {
    if (isMockMode()) {
      await mockDelay();
      return mockEnvelope(mockStore.emergencies);
    }
    return api.get('/emergencies');
  },

  async getById(id) {
    if (isMockMode()) {
      await mockDelay(100);
      const found = mockStore.emergencies.find((e) => e.emergencyId === id || e._id === id);
      if (!found) return { success: false, data: null, error: 'Emergency not found', isMock: true };
      return mockEnvelope(found);
    }
    return api.get(`/emergencies/${id}`);
  },

  async create(payload) {
    if (isMockMode()) {
      await mockDelay(160);
      const nextNum = 1001 + mockStore.emergencies.length;
      const item = {
        _id: `mock-emg-${Date.now()}`,
        emergencyId: `EMG-${nextNum}`,
        title: payload.title || `${payload.location?.name || 'Incident'} ${payload.disasterType}`,
        disasterType: payload.disasterType || 'Flood',
        location: payload.location || { name: 'Unknown Sector', region: 'Operational Zone', lat: 26.18, lng: 91.74 },
        affectedPeople: Number(payload.affectedPeople) || 100,
        priority: payload.priority || 'High',
        status: 'Active',
        severityScore: payload.priority === 'Critical' ? 92 : payload.priority === 'High' ? 78 : 55,
        description: payload.description || 'Field incident registered.',
        weatherSummary: 'Simulated weather telemetry (Demo)',
        reportedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isMock: true,
      };
      mockStore.emergencies.unshift(item);
      socketService.emitLocal('emergencyCreated', item);
      return mockEnvelope(item, 'Emergency registered (Demo)');
    }
    return api.post('/emergencies', payload);
  },

  async update(id, payload) {
    if (isMockMode()) {
      await mockDelay(140);
      const idx = mockStore.emergencies.findIndex((e) => e.emergencyId === id || e._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Emergency not found', isMock: true };
      const updated = { ...mockStore.emergencies[idx], ...payload, updatedAt: new Date().toISOString() };
      mockStore.emergencies[idx] = updated;
      if (payload.priority) {
        socketService.emitLocal('emergencyPriorityUpdated', updated);
      }
      return mockEnvelope(updated, 'Emergency updated (Demo)');
    }
    return api.put(`/emergencies/${id}`, payload);
  },

  async remove(id) {
    if (isMockMode()) {
      await mockDelay(120);
      const idx = mockStore.emergencies.findIndex((e) => e.emergencyId === id || e._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Emergency not found', isMock: true };
      const [removed] = mockStore.emergencies.splice(idx, 1);
      return mockEnvelope(removed, 'Emergency deleted (Demo)');
    }
    return api.delete(`/emergencies/${id}`);
  },

  async getReliefCamps() {
    if (isMockMode()) {
      return mockEnvelope(mockStore.reliefCamps);
    }
    return api.get('/emergencies');
  },
};

export default emergencyService;
