const express = require('express');
const { z } = require('zod');
const warehouseController = require('../controllers/warehouseController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();

const createWarehouseSchema = z.object({
  warehouseId: z.string().optional(),
  warehouseName: z.string().min(2),
  address: z.string().min(2),
  region: z.string().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  location: z
    .object({
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
      coordinates: z.array(z.number()).length(2).optional(),
    })
    .optional(),
  capacity: z.number().min(0),
  availableStock: z.number().min(0).optional(),
  status: z.enum(['Active', 'Inactive']).optional(),
  manager: z.string().optional(),
  contact: z.string().optional(),
});

const updateWarehouseSchema = createWarehouseSchema.partial();

router.use(authMiddleware);

router.get('/', warehouseController.getWarehouses);
router.post('/', requireRole('admin', 'operator'), validate(createWarehouseSchema), warehouseController.createWarehouse);
router.get('/:id', warehouseController.getWarehouseById);
router.put('/:id', requireRole('admin', 'operator'), validate(updateWarehouseSchema), warehouseController.updateWarehouse);

module.exports = router;
