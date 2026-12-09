const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const parseFrontendUrls = (raw) => {
  const value = raw || 'http://localhost:5173,http://localhost:3000';
  return value
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
};

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongodbUri: isProduction
    ? (process.env.MONGODB_URI || '').trim()
    : (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/emergency_swarm').trim(),
  jwtSecret: isProduction
    ? (process.env.JWT_SECRET || '').trim()
    : process.env.JWT_SECRET || 'dev-emergency-swarm-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim(),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  frontendUrls: parseFrontendUrls(process.env.FRONTEND_URL),
  osrmBaseUrl: (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/+$/, ''),
  openMeteoUrl: (process.env.OPEN_METEO_URL || 'https://api.open-meteo.com/v1/forecast').replace(/\/+$/, ''),
  enableVehicleSimulator: String(process.env.ENABLE_VEHICLE_SIMULATOR ?? (isProduction ? 'false' : 'true')).toLowerCase() !== 'false',
};

module.exports = env;
