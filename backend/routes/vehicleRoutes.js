const express = require('express');
const { z } = require('zod');
const vehicleController = require('../controllers/vehicleController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();

const createVehicleSchema = z.object({
  vehicleId: z.string().optional(),
  vehicleName: z.string().optional(),
  vehicleType: z.string().min(2),
  driverName: z.string().min(2),
  warehouseId: z.string().nullable().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  currentLocation: z
    .object({
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
      coordinates: z.array(z.number()).length(2).optional(),
    })
    .optional(),
  locationSource: z.enum(['simulated', 'gps']).optional(),
  capacity: z.number().min(1),
  currentLoad: z.number().min(0).optional(),
  fuelStatus: z.number().min(0).max(100).optional(),
  availability: z.enum(['Available', 'Assigned', 'On the Way', 'Maintenance']).optional(),
});

const updateVehicleSchema = createVehicleSchema.partial();

router.use(authMiddleware);

router.get('/', vehicleController.getVehicles);
router.get('/available', vehicleController.getAvailableVehicles);
router.post('/', requireRole('admin', 'operator'), validate(createVehicleSchema), vehicleController.createVehicle);
router.put('/:id', requireRole('admin', 'operator'), validate(updateVehicleSchema), vehicleController.updateVehicle);

module.exports = router;
