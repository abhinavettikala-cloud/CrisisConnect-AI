const activeRuns = new Map();

function acquireLock(requestId) {
  const key = String(requestId);
  if (activeRuns.has(key)) {
    return false;
  }
  activeRuns.set(key, { startedAt: Date.now() });
  return true;
}

function releaseLock(requestId) {
  activeRuns.delete(String(requestId));
}

function isRunning(requestId) {
  return activeRuns.has(String(requestId));
}

function getActiveRunIds() {
  return Array.from(activeRuns.keys());
}

module.exports = {
  acquireLock,
  releaseLock,
  isRunning,
  getActiveRunIds,
};
