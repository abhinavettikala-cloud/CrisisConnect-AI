import axios from 'axios';
import { mockEmergencies, mockReliefCamps } from '../mock/emergencies';
import { mockWarehouses } from '../mock/warehouses';
import { mockSupplies } from '../mock/supplies';
import { mockVehicles } from '../mock/vehicles';
import { mockRequests } from '../mock/requests';
import { mockDeliveries } from '../mock/deliveries';
import { mockAgents } from '../mock/agents';
import { mockAlerts } from '../mock/alerts';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// Runtime data mode: in production with VITE_API_URL set, default to live backend unless VITE_USE_MOCK=true
const defaultMockMode = import.meta.env.PROD && import.meta.env.VITE_API_URL ? 'false' : 'true';
let mockModeEnabled = String(import.meta.env.VITE_USE_MOCK ?? defaultMockMode).toLowerCase() !== 'false';
const modeListeners = new Set();

export function isMockMode() {
  return mockModeEnabled;
}

export function setMockMode(nextVal) {
  mockModeEnabled = Boolean(nextVal);
  modeListeners.forEach((cb) => {
    try {
      cb(mockModeEnabled);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeMockMode(listener) {
  modeListeners.add(listener);
  return () => modeListeners.delete(listener);
}

// JWT getter wired by AuthContext (kept strictly in memory)
let authTokenGetter = () => null;
export function registerAuthTokenGetter(getter) {
  authTokenGetter = typeof getter === 'function' ? getter : () => null;
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = authTokenGetter();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (payload && typeof payload === 'object' && 'success' in payload) {
      return payload;
    }
    return {
      success: true,
      data: payload,
      isMock: false,
    };
  },
  (error) => {
    const serverMessage =
      error?.response?.data?.error ||
      error?.response?.data?.message ||
      error?.message ||
      'Unable to reach backend service.';
    return Promise.resolve({
      success: false,
      data: null,
      error: serverMessage,
      status: error?.response?.status || 0,
      isMock: false,
    });
  }
);

// Deep clone helper for in-memory mock store (cleared on full page refresh; never written to localStorage)
function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export const mockStore = {
  emergencies: clone(mockEmergencies),
  reliefCamps: clone(mockReliefCamps),
  warehouses: clone(mockWarehouses),
  supplies: clone(mockSupplies),
  vehicles: clone(mockVehicles),
  requests: clone(mockRequests),
  deliveries: clone(mockDeliveries),
  agents: clone(mockAgents),
  alerts: clone(mockAlerts),
  weatherUpdatedAt: new Date().toISOString(),
  simulateAgentFailure: false,
};

export function mockEnvelope(data, message = 'OK') {
  return {
    success: true,
    data: clone(data),
    message,
    isMock: true,
  };
}

export function mockDelay(ms = 140) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default api;
