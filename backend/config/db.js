const mongoose = require('mongoose');
const env = require('./env');

let replicaSetSupported = false;

async function detectReplicaSet() {
  try {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    replicaSetSupported = Boolean(info.setName || info.msg === 'isdbgrid');
  } catch {
    replicaSetSupported = false;
  }
  return replicaSetSupported;
}

async function connectDB(uri = env.mongodbUri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured. Set MONGODB_URI to your MongoDB Atlas connection string.');
  }

  if (env.nodeEnv === 'production' && /localhost|127\.0\.0\.1/i.test(uri)) {
    throw new Error('Production environment must use MongoDB Atlas (MONGODB_URI cannot point to localhost).');
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    await detectReplicaSet();
    return mongoose.connection;
  } catch (err) {
    const safeMessage = err && err.message ? err.message.replace(/\/\/([^@]+)@/, '//***:***@') : 'Unknown MongoDB error';
    throw new Error(`MongoDB connection failed: ${safeMessage}`);
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  replicaSetSupported = false;
}

function supportsTransactions() {
  return replicaSetSupported;
}

function getDbState() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    readyState: mongoose.connection.readyState,
    status: states[mongoose.connection.readyState] || 'unknown',
    transactionsSupported: replicaSetSupported,
  };
}

module.exports = {
  connectDB,
  disconnectDB,
  detectReplicaSet,
  supportsTransactions,
  getDbState,
};
