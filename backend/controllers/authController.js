const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { sendSuccess, sendError } = require('../utils/response');

const BCRYPT_COST = 10;

function signToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return sendError(res, 'An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    // Only allow viewer or operator self-registration unless explicitly created by seed/admin
    const assignedRole = ['operator', 'viewer'].includes(role) ? role : 'viewer';

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: assignedRole,
    });

    const token = signToken(user);
    return sendSuccess(
      res,
      { user: user.toSafeObject(), token },
      'User registered successfully',
      201
    );
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return sendError(res, 'Invalid email or password.', 401);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return sendError(res, 'Invalid email or password.', 401);
    }

    const token = signToken(user);
    return sendSuccess(res, { user: user.toSafeObject(), token }, 'Login successful');
  } catch (err) {
    return next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return sendError(res, 'User not found.', 404);
    }
    return sendSuccess(res, user.toSafeObject());
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getProfile,
};
