process.env.NODE_ENV = 'test';
process.env.ENABLE_VEHICLE_SIMULATOR = 'false';
process.env.JWT_SECRET = 'test-jwt-secret-for-jest';

const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { detectReplicaSet } = require('../config/db');

let replSet = null;

async function setupTestDB() {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = replSet.getUri();
  await mongoose.connect(uri);
  await detectReplicaSet();
  return uri;
}

async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function teardownTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (replSet) {
    await replSet.stop();
    replSet = null;
  }
}

module.exports = {
  setupTestDB,
  clearTestDB,
  teardownTestDB,
};
