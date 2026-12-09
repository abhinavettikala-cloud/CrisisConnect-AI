const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const isTest = env.nodeEnv === 'test';

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 5000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many requests, please try again later.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many authentication attempts. Please try again later.',
  },
});

const agentLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: isTest ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many AI agent orchestration requests. Please slow down.',
  },
});

module.exports = {
  generalLimiter,
  authLimiter,
  agentLimiter,
};
