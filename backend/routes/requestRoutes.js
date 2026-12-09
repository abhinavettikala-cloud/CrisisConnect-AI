const express = require('express');
const { z } = require('zod');
const requestController = require('../controllers/requestController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();

const supplyReqSchema = z.object({
  category: z.enum(['food', 'water', 'medicine', 'first-aid', 'blankets', 'equipment']),
  quantity: z.number().min(0),
});

const createRequestSchema = z.object({
  requestId: z.string().optional(),
  emergencyId: z.string().optional(),
  location: z.union([
    z.string().min(2),
    z.object({
      name: z.string().min(2),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    }),
  ]),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  disasterType: z.enum(['flood', 'earthquake', 'cyclone', 'landslide', 'other', 'Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Other']),
  requiredSupplies: z.array(supplyReqSchema).optional(),
  foodPackets: z.number().min(0).optional(),
  waterBottles: z.number().min(0).optional(),
  firstAidKits: z.number().min(0).optional(),
  affectedPeople: z.number().min(1),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  notes: z.string().optional(),
});

const updateRequestSchema = z.object({
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  status: z.enum(['Pending', 'Planned', 'Approved', 'In Progress', 'Completed', 'Rejected', 'Failed']).optional(),
  notes: z.string().optional(),
});

router.use(authMiddleware);

router.get('/', requestController.getRequests);
router.post('/', requireRole('admin', 'operator'), validate(createRequestSchema), requestController.createRequest);
router.get('/:id', requestController.getRequestById);
router.put('/:id', requireRole('admin', 'operator'), validate(updateRequestSchema), requestController.updateRequest);

module.exports = router;
