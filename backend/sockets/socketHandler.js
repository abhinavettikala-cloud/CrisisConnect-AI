const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const Delivery = require('../models/Delivery');
const Vehicle = require('../models/Vehicle');
const { setIO, emitEvent } = require('../services/notificationService');

let simulatorInterval = null;

function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.frontendUrls,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  // Authenticate socket handshake with JWT
  io.use((socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();

      if (!authToken) {
        return next(new Error('Authentication error: JWT token required'));
      }

      const decoded = jwt.verify(authToken, env.jwtSecret);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error('Authentication error: invalid or expired JWT'));
    }
  });

  io.on('connection', (socket) => {
    socket.emit('connected', {
      userId: socket.user?.id,
      role: socket.user?.role,
      at: new Date().toISOString(),
    });
  });

  setIO(io);

  if (env.enableVehicleSimulator && env.nodeEnv !== 'test') {
    startVehicleSimulator();
  }

  return io;
}

function startVehicleSimulator(intervalMs = 10000) {
  if (simulatorInterval) clearInterval(simulatorInterval);

  simulatorInterval = setInterval(async () => {
    try {
      const activeDeliveries = await Delivery.find({
        deliveryStatus: { $in: ['Dispatched', 'In Transit'] },
        progressPercent: { $lt: 98 },
      }).limit(10);

      for (const del of activeDeliveries) {
        const vehicle = await Vehicle.findById(del.vehicleId);
        if (!vehicle) continue;

        const nextProgress = Math.min(98, (del.progressPercent || 10) + 5);
        const origLng = vehicle.currentLocation?.coordinates?.[0] ?? del.destination.lng;
        const origLat = vehicle.currentLocation?.coordinates?.[1] ?? del.destination.lat;
        const destLng = del.destination.lng;
        const destLat = del.destination.lat;

        const newLng = origLng + (destLng - origLng) * 0.2;
        const newLat = origLat + (destLat - origLat) * 0.2;

        vehicle.currentLocation = { type: 'Point', coordinates: [newLng, newLat] };
        vehicle.locationSource = 'simulated';
        vehicle.locationUpdatedAt = new Date();
        await vehicle.save();

        del.progressPercent = nextProgress;
        if (del.deliveryStatus === 'Dispatched') {
          del.deliveryStatus = 'In Transit';
        }
        await del.save();

        emitEvent('vehicleLocationUpdated', {
          ...vehicle.toObject(),
          deliveryId: del.deliveryId,
          progressPercent: del.progressPercent,
          locationSource: 'simulated',
        });
      }
    } catch {
      // Ignore transient simulator errors
    }
  }, intervalMs);
}

function stopVehicleSimulator() {
  if (simulatorInterval) {
    clearInterval(simulatorInterval);
    simulatorInterval = null;
  }
}

module.exports = {
  initSockets,
  startVehicleSimulator,
  stopVehicleSimulator,
};
