const Alert = require('../models/Alert');
const { generateShortId } = require('../utils/idGenerator');

let ioInstance = null;

function setIO(io) {
  ioInstance = io;
}

function getIO() {
  return ioInstance;
}

function emitEvent(eventName, payload) {
  if (!ioInstance) return;
  const enriched =
    payload && typeof payload === 'object' && !Array.isArray(payload)
      ? { ...payload, at: new Date().toISOString() }
      : { data: payload, at: new Date().toISOString() };
  ioInstance.emit(eventName, enriched);
}

async function createAndEmitAlert({ alertType, severity = 'info', message, location = null, isDemo = false }) {
  const alert = await Alert.create({
    alertId: generateShortId('ALT'),
    alertType,
    severity,
    message,
    location,
    acknowledged: false,
    isDemo,
  });
  const plain = alert.toObject();
  emitEvent('newAlert', plain);
  return plain;
}

module.exports = {
  setIO,
  getIO,
  emitEvent,
  createAndEmitAlert,
};
