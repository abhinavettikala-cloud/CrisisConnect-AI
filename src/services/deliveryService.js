import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';
import socketService from './socket';

export const deliveryService = {
  async getAll() {
    if (isMockMode()) {
      await mockDelay();
      return mockEnvelope(mockStore.deliveries);
    }
    return api.get('/deliveries');
  },

  async getById(id) {
    if (isMockMode()) {
      await mockDelay(100);
      const found = mockStore.deliveries.find((d) => d.deliveryId === id || d._id === id);
      if (!found) return { success: false, data: null, error: 'Delivery not found', isMock: true };
      return mockEnvelope(found);
    }
    return api.get(`/deliveries/${id}`);
  },

  async create(payload) {
    if (isMockMode()) {
      await mockDelay(160);
      const nextNum = 3001 + mockStore.deliveries.length;
      const item = {
        _id: `mock-del-${Date.now()}`,
        deliveryId: `DEL-${nextNum}`,
        ...payload,
        deliveryStatus: payload.deliveryStatus || 'Approved',
        isMock: true,
      };
      mockStore.deliveries.unshift(item);
      return mockEnvelope(item, 'Delivery created (Demo)');
    }
    return api.post('/deliveries', payload);
  },

  async updateStatus(id, status, note = '') {
    if (isMockMode()) {
      await mockDelay(150);
      const idx = mockStore.deliveries.findIndex((d) => d.deliveryId === id || d._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Delivery not found', isMock: true };
      const delivery = mockStore.deliveries[idx];
      const now = new Date().toISOString();

      delivery.deliveryStatus = status;
      if (status === 'In Transit') {
        delivery.progressPercent = Math.max(delivery.progressPercent, 35);
      } else if (status === 'Delivered') {
        delivery.progressPercent = 100;
        delivery.etaMinutes = 0;
        delivery.currentPosition = { lat: delivery.destination.lat, lng: delivery.destination.lng };
      }

      delivery.statusHistory = [
        ...(delivery.statusHistory || []),
        {
          status,
          timestamp: now,
          note: note || `Status transitioned to ${status}.`,
        },
      ];

      // Sync vehicle & request states
      const vehicle = mockStore.vehicles.find((v) => v.vehicleId === delivery.vehicleId);
      if (vehicle) {
        if (status === 'In Transit') vehicle.status = 'On the Way';
        if (status === 'Delivered') {
          vehicle.status = 'Available';
          vehicle.currentLoadKg = 0;
          vehicle.assignedDeliveryId = null;
        }
      }

      const request = mockStore.requests.find((r) => r.requestId === delivery.requestId);
      if (request && status === 'Delivered') {
        request.status = 'Completed';
        request.updatedAt = now;
      }

      if (status === 'In Transit') socketService.emitLocal('deliveryStarted', delivery);
      if (status === 'Delivered') socketService.emitLocal('deliveryCompleted', delivery);

      return mockEnvelope(delivery, `Delivery updated to ${status} (Demo)`);
    }
    return api.put(`/deliveries/${id}/status`, { deliveryStatus: status, note });
  },
};

export default deliveryService;
