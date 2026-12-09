const express = require('express');
const { z } = require('zod');
const emergencyController = require('../controllers/emergencyController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();

const supplyReqSchema = z.object({
  category: z.enum(['food', 'water', 'medicine', 'first-aid', 'blankets', 'equipment']),
  quantity: z.number().min(0),
});

const createEmergencySchema = z.object({
  emergencyId: z.string().optional(),
  title: z.string().optional(),
  disasterType: z.enum(['flood', 'earthquake', 'cyclone', 'landslide', 'other']),
  description: z.string().min(3),
  location: z.object({
    name: z.string().min(2),
    region: z.string().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    coordinates: z.array(z.number()).length(2).optional(),
  }),
  affectedPopulation: z.number().min(0),
  requiredSupplies: z.array(supplyReqSchema).optional(),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled']).optional(),
});

const updateEmergencySchema = createEmergencySchema.partial();

router.use(authMiddleware);

router.get('/', emergencyController.getEmergencies);
router.post('/', requireRole('admin', 'operator'), validate(createEmergencySchema), emergencyController.createEmergency);
router.get('/:id', emergencyController.getEmergencyById);
router.put('/:id', requireRole('admin', 'operator'), validate(updateEmergencySchema), emergencyController.updateEmergency);
router.delete('/:id', requireRole('admin', 'operator'), emergencyController.deleteEmergency);

module.exports = router;
