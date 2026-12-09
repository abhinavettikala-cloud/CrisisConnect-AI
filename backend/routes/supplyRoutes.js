const express = require('express');
const { z } = require('zod');
const supplyController = require('../controllers/supplyController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();

const createSupplySchema = z.object({
  supplyId: z.string().optional(),
  supplyName: z.string().min(2),
  category: z.enum(['food', 'water', 'medicine', 'first-aid', 'blankets', 'equipment']),
  quantity: z.number().min(0),
  reservedQuantity: z.number().min(0).optional(),
  distributedQuantity: z.number().min(0).optional(),
  unit: z.string().min(1).optional(),
  warehouseId: z.string().min(1),
  minThreshold: z.number().min(0).optional(),
  expiryDate: z.string().nullable().optional(),
});

const updateSupplySchema = createSupplySchema.partial();

router.use(authMiddleware);

router.get('/', supplyController.getSupplies);
router.get('/availability', supplyController.getSupplyAvailability);
router.post('/', requireRole('admin', 'operator'), validate(createSupplySchema), supplyController.createSupply);
router.put('/:id', requireRole('admin', 'operator'), validate(updateSupplySchema), supplyController.updateSupply);
router.delete('/:id', requireRole('admin', 'operator'), supplyController.deleteSupply);

module.exports = router;
