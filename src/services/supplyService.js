import api, { isMockMode, mockDelay, mockEnvelope, mockStore } from './api';
import socketService from './socket';

export const supplyService = {
  async getAll() {
    if (isMockMode()) {
      await mockDelay();
      return mockEnvelope(mockStore.supplies);
    }
    return api.get('/supplies');
  },

  async getAvailability(params = {}) {
    if (isMockMode()) {
      await mockDelay(110);
      const filtered = params.warehouseId
        ? mockStore.supplies.filter((s) => s.warehouseId === params.warehouseId)
        : mockStore.supplies;
      return mockEnvelope(filtered);
    }
    return api.get('/supplies/availability', { params });
  },

  async create(payload) {
    if (isMockMode()) {
      await mockDelay(150);
      const nextNum = String(mockStore.supplies.length + 1).padStart(2, '0');
      const item = {
        _id: `mock-sup-${Date.now()}`,
        supplyId: `SUP-${nextNum}`,
        name: payload.name,
        category: payload.category,
        warehouseId: payload.warehouseId,
        availableQuantity: Number(payload.availableQuantity) || 0,
        reservedQuantity: Number(payload.reservedQuantity) || 0,
        distributedQuantity: Number(payload.distributedQuantity) || 0,
        minThreshold: Number(payload.minThreshold) || 100,
        unit: payload.unit || 'units',
        updatedAt: new Date().toISOString(),
        isMock: true,
      };
      mockStore.supplies.unshift(item);
      socketService.emitLocal('inventoryUpdated', item);
      return mockEnvelope(item, 'Supply item added (Demo)');
    }
    return api.post('/supplies', payload);
  },

  async update(id, payload) {
    if (isMockMode()) {
      await mockDelay(140);
      const idx = mockStore.supplies.findIndex((s) => s.supplyId === id || s._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Supply item not found', isMock: true };
      const updated = {
        ...mockStore.supplies[idx],
        ...payload,
        availableQuantity:
          payload.availableQuantity !== undefined
            ? Number(payload.availableQuantity)
            : mockStore.supplies[idx].availableQuantity,
        reservedQuantity:
          payload.reservedQuantity !== undefined
            ? Number(payload.reservedQuantity)
            : mockStore.supplies[idx].reservedQuantity,
        distributedQuantity:
          payload.distributedQuantity !== undefined
            ? Number(payload.distributedQuantity)
            : mockStore.supplies[idx].distributedQuantity,
        minThreshold:
          payload.minThreshold !== undefined
            ? Number(payload.minThreshold)
            : mockStore.supplies[idx].minThreshold,
        updatedAt: new Date().toISOString(),
      };
      mockStore.supplies[idx] = updated;
      socketService.emitLocal('inventoryUpdated', updated);
      return mockEnvelope(updated, 'Supply stock updated (Demo)');
    }
    return api.put(`/supplies/${id}`, payload);
  },

  async remove(id) {
    if (isMockMode()) {
      await mockDelay(120);
      const idx = mockStore.supplies.findIndex((s) => s.supplyId === id || s._id === id);
      if (idx === -1) return { success: false, data: null, error: 'Supply item not found', isMock: true };
      const [removed] = mockStore.supplies.splice(idx, 1);
      socketService.emitLocal('inventoryUpdated', removed);
      return mockEnvelope(removed, 'Supply item removed (Demo)');
    }
    return api.delete(`/supplies/${id}`);
  },
};

export default supplyService;
