import { io } from 'socket.io-client';
import { SOCKET_URL, isMockMode, mockStore } from './api';

export const SOCKET_EVENTS = [
  'emergencyCreated',
  'emergencyPriorityUpdated',
  'weatherRiskUpdated',
  'inventoryUpdated',
  'vehicleLocationUpdated',
  'agentStatusUpdated',
  'deliveryPlanGenerated',
  'deliveryApproved',
  'deliveryStarted',
  'deliveryCompleted',
  'newAlert',
];

class SwarmSocketManager {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.connected = false;
    this.statusListeners = new Set();
    this.mockTimer = null;
    this.tickCount = 0;
  }

  connect(token = null) {
    this.disconnect();

    if (isMockMode()) {
      this.connected = true;
      this._notifyStatus(true, 'Mock Stream');
      this._startMockSimulation();
      return;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 5,
      auth: token ? { token } : undefined,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      this._notifyStatus(true, 'Live Socket');
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this._notifyStatus(false, 'Disconnected');
    });

    this.socket.on('connect_error', () => {
      this.connected = false;
      this._notifyStatus(false, 'Unavailable');
    });

    // Forward registered events
    SOCKET_EVENTS.forEach((eventName) => {
      this.socket.on(eventName, (payload) => {
        this._dispatch(eventName, payload);
      });
    });
  }

  disconnect() {
    if (this.mockTimer) {
      clearInterval(this.mockTimer);
      this.mockTimer = null;
    }
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
    this._notifyStatus(false, 'Disconnected');
  }

  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(callback);
    return () => {
      const set = this.listeners.get(eventName);
      if (set) set.delete(callback);
    };
  }

  emitLocal(eventName, payload) {
    this._dispatch(eventName, payload);
  }

  onStatusChange(cb) {
    this.statusListeners.add(cb);
    cb({ connected: this.connected, mode: isMockMode() ? 'Mock Stream' : 'Live Socket' });
    return () => this.statusListeners.delete(cb);
  }

  _notifyStatus(connected, mode) {
    this.statusListeners.forEach((cb) => {
      try {
        cb({ connected, mode });
      } catch {
        // ignore
      }
    });
  }

  _dispatch(eventName, payload) {
    const set = this.listeners.get(eventName);
    if (!set) return;
    set.forEach((cb) => {
      try {
        cb(payload);
      } catch {
        // ignore listener errors
      }
    });
  }

  _startMockSimulation() {
    if (this.mockTimer) clearInterval(this.mockTimer);
    this.mockTimer = setInterval(() => {
      this.tickCount += 1;
      const now = new Date().toISOString();

      // Rotate simulated real-time updates for demonstration
      const step = this.tickCount % 3;
      if (step === 1) {
        // Nudge an active in-transit vehicle slightly along its route
        const activeDeliveries = mockStore.deliveries.filter(
          (d) => d.deliveryStatus === 'In Transit' && d.progressPercent < 96
        );
        if (activeDeliveries.length > 0) {
          const delivery = activeDeliveries[this.tickCount % activeDeliveries.length];
          delivery.progressPercent = Math.min(98, delivery.progressPercent + 2);
          delivery.etaMinutes = Math.max(4, delivery.etaMinutes - 1);
          const t = delivery.progressPercent / 100;
          delivery.currentPosition = {
            lat:
              delivery.origin.lat +
              (delivery.destination.lat - delivery.origin.lat) * t,
            lng:
              delivery.origin.lng +
              (delivery.destination.lng - delivery.origin.lng) * t,
          };
          const vehicle = mockStore.vehicles.find((v) => v.vehicleId === delivery.vehicleId);
          if (vehicle) {
            vehicle.location = {
              ...vehicle.location,
              lat: delivery.currentPosition.lat,
              lng: delivery.currentPosition.lng,
            };
          }
          this._dispatch('vehicleLocationUpdated', {
            vehicleId: delivery.vehicleId,
            deliveryId: delivery.deliveryId,
            location: delivery.currentPosition,
            progressPercent: delivery.progressPercent,
            etaMinutes: delivery.etaMinutes,
            timestamp: now,
            isMock: true,
          });
        }
      } else if (step === 2) {
        // Weather risk heartbeat
        mockStore.weatherUpdatedAt = now;
        this._dispatch('weatherRiskUpdated', {
          region: 'Assam Valley Basin',
          rainfallMmHr: 46 + (this.tickCount % 7),
          windKmh: 40 + (this.tickCount % 6),
          fetchedAt: now,
          source: 'Simulated Weather Feed (Demo)',
          isMock: true,
        });
      } else {
        // Agent heartbeat
        const agent = mockStore.agents[this.tickCount % mockStore.agents.length];
        if (agent && agent.status !== 'Failed') {
          agent.lastExecutionTime = now;
          this._dispatch('agentStatusUpdated', {
            agentId: agent.agentId,
            status: agent.status,
            lastExecutionTime: now,
            isMock: true,
          });
        }
      }
    }, 9000);
  }
}

export const socketService = new SwarmSocketManager();
export default socketService;
