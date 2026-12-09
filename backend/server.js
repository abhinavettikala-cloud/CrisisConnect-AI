const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const env = require('./config/env');
const { connectDB, getDbState } = require('./config/db');
const { getGeminiStatus } = require('./config/gemini');
const { generalLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { initSockets } = require('./sockets/socketHandler');
const { sendSuccess } = require('./utils/response');

const authRoutes = require('./routes/authRoutes');
const emergencyRoutes = require('./routes/emergencyRoutes');
const supplyRoutes = require('./routes/supplyRoutes');
const warehouseRoutes = require('./routes/warehouseRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const requestRoutes = require('./routes/requestRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const agentRoutes = require('./routes/agentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.frontendUrls.includes(origin) || env.nodeEnv === 'test') {
        return callback(null, true);
      }
      return callback(new Error('CORS policy: origin not allowed'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}
app.use('/api', generalLimiter);

app.get('/', (req, res) => {
  return sendSuccess(res, {
    service: 'Autonomous Emergency Response & Supply Chain Logistics Swarm API',
    health: '/api/health',
    docs: 'See backend/README.md for REST API and Socket.IO endpoints',
  }, 'Backend API is running');
});

// Health endpoint (no auth required)
app.get('/api/health', (req, res) => {
  const db = getDbState();
  const gemini = getGeminiStatus();
  return sendSuccess(res, {
    status: db.readyState === 1 ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    database: db,
    gemini,
    externalServices: {
      openMeteo: env.openMeteoUrl,
      osrm: env.osrmBaseUrl,
    },
    vehicleSimulatorEnabled: env.enableVehicleSimulator,
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/emergencies', emergencyRoutes);
app.use('/api/supplies', supplyRoutes);
app.use('/api/warehouses', warehouseRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const server = http.createServer(app);
const io = initSockets(server);

async function startServer() {
  try {
    if (env.nodeEnv === 'production' && !env.jwtSecret) {
      throw new Error('JWT_SECRET is required in production.');
    }
    await connectDB(env.mongodbUri);
    await new Promise((resolve) => {
      server.listen(env.port, () => {
        console.log(`Emergency Swarm Backend listening on port ${env.port} (${env.nodeEnv})`);
        resolve();
      });
    });
  } catch (err) {
    console.error('Fatal startup error:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  server,
  io,
  startServer,
};
