const express = require('express');
const { z } = require('zod');
const deliveryController = require('../controllers/deliveryController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();

const createDeliverySchema = z.object({
  deliveryId: z.string().optional(),
  reliefRequestId: z.string().min(1),
  vehicleId: z.string().min(1),
  warehouseId: z.string().min(1),
  destination: z.object({
    name: z.string().min(1),
    lat: z.number(),
    lng: z.number(),
  }),
  supplies: z.array(
    z.object({
      supplyId: z.string().min(1),
      category: z.string().min(1),
      quantity: z.number().min(1),
    })
  ),
  route: z.any().optional(),
  estimatedArrival: z.string().optional(),
});

const updateStatusSchema = z.object({
  deliveryStatus: z.enum(['Planned', 'Approved', 'Dispatched', 'In Transit', 'Delivered', 'Cancelled', 'Failed']),
  note: z.string().optional(),
});

router.use(authMiddleware);

router.get('/', deliveryController.getDeliveries);
router.post('/', requireRole('admin', 'operator'), validate(createDeliverySchema), deliveryController.createDelivery);
router.get('/:id', deliveryController.getDeliveryById);
router.put('/:id/status', requireRole('admin', 'operator'), validate(updateStatusSchema), deliveryController.updateDeliveryStatus);

module.exports = router;
