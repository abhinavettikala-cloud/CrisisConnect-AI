const express = require('express');
const { z } = require('zod');
const agentController = require('../controllers/agentController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');
const { agentLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const requestRefSchema = z
  .object({
    requestId: z.string().min(1).optional(),
    reliefRequestId: z.string().min(1).optional(),
  })
  .refine((d) => Boolean(d.requestId || d.reliefRequestId), {
    message: 'requestId or reliefRequestId is required',
  });

const approveSchema = z
  .object({
    requestId: z.string().min(1).optional(),
    reliefRequestId: z.string().min(1).optional(),
    approved: z.boolean().optional(),
    adminName: z.string().optional(),
    reason: z.string().optional(),
  })
  .refine((d) => Boolean(d.requestId || d.reliefRequestId), {
    message: 'requestId or reliefRequestId is required',
  });

const rejectSchema = z
  .object({
    requestId: z.string().min(1).optional(),
    reliefRequestId: z.string().min(1).optional(),
    reason: z.string().optional(),
  })
  .refine((d) => Boolean(d.requestId || d.reliefRequestId), {
    message: 'requestId or reliefRequestId is required',
  });

router.use(authMiddleware);

router.get('/status', agentController.getAgentStatus);
router.get('/logs', agentController.getAgentLogs);
router.post(
  '/analyze-emergency',
  agentLimiter,
  requireRole('admin', 'operator'),
  validate(requestRefSchema),
  agentController.analyzeEmergency
);
router.post(
  '/coordinate-delivery',
  agentLimiter,
  requireRole('admin', 'operator'),
  validate(requestRefSchema),
  agentController.coordinateDelivery
);
router.post(
  '/approve-delivery',
  agentLimiter,
  requireRole('admin'),
  validate(approveSchema),
  agentController.approveDelivery
);
router.post(
  '/reject-delivery',
  agentLimiter,
  requireRole('admin'),
  validate(rejectSchema),
  agentController.rejectDelivery
);

module.exports = router;
