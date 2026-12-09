import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';
import socketService from './socket';

export const vehicleService = {
  async getAll() {
    if (isMockMode()) {
      await mockDelay();
      return mockEnvelope(mockStore.vehicles);
    }
    return api.get('/vehicles');
  },

  async getAvailable() {
    if (isMockMode()) {
      await mockDelay(100);
      return mockEnvelope(mockStore.vehicles.filter((v) => v.status === 'Available'));
    }
    return api.get('/vehicles/available');
  },

  async create(payload) {
    if (isMockMode()) {
      await mockDelay(150);
      const nextNum = String(mockStore.vehicles.length + 1).padStart(2, '0');
      const wh = mockStore.warehouses.find((w) => w.warehouseId === payload.warehouseId) || mockStore.warehouses[0];
      const item = {
        _id: `mock-veh-${Date.now()}`,
        vehicleId: `VEH-${nextNum}`,
        name: payload.name,
        type: payload.type || 'Heavy Relief Truck',
        driver: payload.driver || 'Unassigned',
        warehouseId: wh?.warehouseId || 'WH-01',
        location: {
          label: payload.locationLabel || wh?.name || 'Central Depot',
          lat: wh?.location?.lat || 26.15,
          lng: wh?.location?.lng || 91.74,
        },
        capacityKg: Number(payload.capacityKg) || 5000,
        currentLoadKg: Number(payload.currentLoadKg) || 0,
        fuelPercent: Number(payload.fuelPercent) ?? 100,
        status: payload.status || 'Available',
        assignedDeliveryId: null,
        isMock: true,
      };
      mockStore.vehicles.unshift(item);
      return mockEnvelope(item, 'Vehicle added to fleet (Demo)');
    }
    return api.post('/vehicles', payload);
  },

  async update(id, payload) {
    if (isMockMode()) {
      await mockDelay(140);
      const idx = mockStore.vehicles.findIndex((v) => v.vehicleId === id || v._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Vehicle not found', isMock: true };
      const updated = {
        ...mockStore.vehicles[idx],
        ...payload,
        capacityKg: payload.capacityKg !== undefined ? Number(payload.capacityKg) : mockStore.vehicles[idx].capacityKg,
        currentLoadKg:
          payload.currentLoadKg !== undefined ? Number(payload.currentLoadKg) : mockStore.vehicles[idx].currentLoadKg,
        fuelPercent:
          payload.fuelPercent !== undefined ? Number(payload.fuelPercent) : mockStore.vehicles[idx].fuelPercent,
      };
      mockStore.vehicles[idx] = updated;
      socketService.emitLocal('vehicleLocationUpdated', updated);
      return mockEnvelope(updated, 'Vehicle updated (Demo)');
    }
    return api.put(`/vehicles/${id}`, payload);
  },
};

export default vehicleService;
