import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';

export const warehouseService = {
  async getAll() {
    if (isMockMode()) {
      await mockDelay();
      return mockEnvelope(mockStore.warehouses);
    }
    return api.get('/warehouses');
  },

  async getById(id) {
    if (isMockMode()) {
      await mockDelay(100);
      const found = mockStore.warehouses.find((w) => w.warehouseId === id || w._id === id);
      if (!found) return { success: false, data: null, error: 'Warehouse not found', isMock: true };
      return mockEnvelope(found);
    }
    return api.get(`/warehouses/${id}`);
  },

  async create(payload) {
    if (isMockMode()) {
      await mockDelay(150);
      const nextNum = String(mockStore.warehouses.length + 1).padStart(2, '0');
      const item = {
        _id: `mock-wh-${Date.now()}`,
        warehouseId: `WH-${nextNum}`,
        name: payload.name,
        region: payload.region || 'Regional Hub',
        location: {
          address: payload.address || 'Logistics Park',
          lat: Number(payload.lat) || 26.15,
          lng: Number(payload.lng) || 91.74,
        },
        capacity: Number(payload.capacity) || 10000,
        currentStock: Number(payload.currentStock) || 0,
        status: payload.status || 'Operational',
        manager: payload.manager || 'Operations Lead',
        contact: payload.contact || '+1-555-0100',
        updatedAt: new Date().toISOString(),
        isMock: true,
      };
      mockStore.warehouses.unshift(item);
      return mockEnvelope(item, 'Warehouse created (Demo)');
    }
    return api.post('/warehouses', payload);
  },

  async update(id, payload) {
    if (isMockMode()) {
      await mockDelay(140);
      const idx = mockStore.warehouses.findIndex((w) => w.warehouseId === id || w._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Warehouse not found', isMock: true };
      const existing = mockStore.warehouses[idx];
      const updated = {
        ...existing,
        ...payload,
        capacity: payload.capacity !== undefined ? Number(payload.capacity) : existing.capacity,
        currentStock: payload.currentStock !== undefined ? Number(payload.currentStock) : existing.currentStock,
        location: {
          ...existing.location,
          ...(payload.address ? { address: payload.address } : {}),
          ...(payload.lat !== undefined ? { lat: Number(payload.lat) } : {}),
          ...(payload.lng !== undefined ? { lng: Number(payload.lng) } : {}),
        },
        updatedAt: new Date().toISOString(),
      };
      mockStore.warehouses[idx] = updated;
      return mockEnvelope(updated, 'Warehouse updated (Demo)');
    }
    return api.put(`/warehouses/${id}`, payload);
  },
};

export default warehouseService;
